# -*- coding: utf-8 -*-
"""Applications API (T-005): draft express audit, claim flow, document upload.

HTTP wiring only. Persistence uses the shared ORM models; file handling is
confined to ``storage/uploads`` under the backend root.
"""

from __future__ import annotations

import secrets
import uuid
from decimal import Decimal
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import _user_role_codes, get_current_user, get_db
from app.core.config import settings
from app.models.application import Application, StatusHistory
from app.models.communication import Message
from app.models.document import Document
from app.models.user import User
from app.schemas.application import (
    ApplicationOut,
    CallbackRequest,
    DocumentOut,
    DraftAuditCreate,
    MessageCreate,
    MessageOut,
)
from app.services.telegram_notify import send_admin_notification

router = APIRouter(prefix="/api/applications", tags=["applications"])

# --- File upload constraints -------------------------------------------------
# Uploads live under <backend>/storage/uploads. Resolved from this module's
# location so the path never depends on the process working directory.
BACKEND_ROOT = Path(__file__).resolve().parents[2]
UPLOAD_ROOT = (BACKEND_ROOT / "storage" / "uploads").resolve()

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB

# Pre-computed return ranges ("vilka") as fractions of the loan amount.
RETURN_RANGES: dict[str, tuple[Decimal, Decimal]] = {
    "auto": (Decimal("0.08"), Decimal("0.18")),
    "consumer": (Decimal("0.06"), Decimal("0.16")),
    "card": (Decimal("0.06"), Decimal("0.16")),
}


def _calculate_return_range(credit_type: str, loan_amount: Decimal) -> tuple[Decimal, Decimal]:
    """Return the (min, max) expected return for a given credit type."""
    low, high = RETURN_RANGES.get(credit_type, RETURN_RANGES["auto"])
    return (
        (loan_amount * low).quantize(Decimal("0.01")),
        (loan_amount * high).quantize(Decimal("0.01")),
    )


def _generate_draft_token() -> str:
    """Return a URL-safe unique token for the draft-claim flow."""
    return secrets.token_urlsafe(24)


def _create_application(
    db: Session,
    payload: DraftAuditCreate,
    *,
    user_id: int | None,
    draft_token: str | None,
) -> Application:
    """Persist a new application plus its initial status-history entry."""
    pre_min, pre_max = _calculate_return_range(payload.credit_type, payload.loan_amount)

    application = Application(
        user_id=user_id,
        draft_token=draft_token,
        credit_type=payload.credit_type,
        bank=payload.bank,
        loan_amount=payload.loan_amount,
        utm_source=payload.utm_source,
        status="new",
        pre_return_min=pre_min,
        pre_return_max=pre_max,
    )
    db.add(application)
    db.flush()

    comment = (
        "Draft express audit created"
        if draft_token is not None
        else "Application created by authenticated user"
    )
    db.add(
        StatusHistory(
            application_id=application.id,
            status="new",
            comment=comment,
            changed_by=user_id,
        )
    )
    db.commit()
    db.refresh(application)
    return application


def _application_created_text(application: Application, user: User | None) -> str:
    """Build the Russian admin notification for a newly created application."""
    if user is not None:
        client_line = f"Клиент: {user.full_name or '—'} ({user.email})"
    else:
        client_line = "Клиент: анонимный черновик (не привязан к аккаунту)"

    return (
        f"🆕 Новая заявка #{application.id}\n"
        f"{client_line}\n"
        f"Кредит: {application.credit_type or '—'} / "
        f"{application.bank or '—'} / "
        f"{application.loan_amount or '—'}\n"
        f"Ссылка: {settings.SITE_URL}/admin"
    )


@router.post("/draft", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
async def create_draft(payload: DraftAuditCreate, db: Session = Depends(get_db)) -> Application:
    """Create an anonymous draft application and return its claim token."""
    application = _create_application(
        db, payload, user_id=None, draft_token=_generate_draft_token()
    )
    await send_admin_notification(_application_created_text(application, None))
    return application


@router.post(
    "/claim/{draft_token}", response_model=ApplicationOut, status_code=status.HTTP_200_OK
)
async def claim_draft(
    draft_token: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Application:
    """Attach an anonymous draft application to the authenticated user."""
    application = db.execute(
        select(Application).where(
            Application.draft_token == draft_token,
            Application.user_id.is_(None),
        )
    ).scalar_one_or_none()

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Draft application not found",
        )

    application.user_id = current_user.id
    db.add(
        StatusHistory(
            application_id=application.id,
            status="new",
            comment="Application linked to user account",
            changed_by=current_user.id,
        )
    )
    db.commit()
    db.refresh(application)
    await send_admin_notification(_application_created_text(application, current_user))
    return application


@router.post("/", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
async def create_application(
    payload: DraftAuditCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Application:
    """Create an application bound directly to the authenticated user."""
    application = _create_application(
        db, payload, user_id=current_user.id, draft_token=None
    )
    await send_admin_notification(_application_created_text(application, current_user))
    return application


@router.get("/my", response_model=list[ApplicationOut])
def list_my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Application]:
    """Return the current user's applications, newest first."""
    return list(
        db.execute(
            select(Application)
            .where(Application.user_id == current_user.id)
            .options(selectinload(Application.documents))
            .order_by(Application.created_at.desc())
        )
        .scalars()
        .all()
    )


def _validate_upload(file: UploadFile) -> str:
    """Validate extension and return the normalised, lower-case extension."""
    extension = Path(file.filename or "").suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .pdf, .jpg, .jpeg and .png files are allowed",
        )
    return extension


@router.post(
    "/{application_id}/documents",
    response_model=DocumentOut,
    status_code=status.HTTP_201_CREATED,
)
def upload_document(
    application_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Document:
    """Upload a document for an application owned by the current user."""
    application = db.get(Application, application_id)
    if application is None or application.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    extension = _validate_upload(file)

    content = file.file.read()
    if len(content) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File exceeds the 15 MB limit",
        )

    # Build the target path and confirm it stays strictly inside UPLOAD_ROOT,
    # guarding against directory traversal via crafted filenames.
    target_dir = (UPLOAD_ROOT / str(application_id)).resolve()
    target_path = (target_dir / f"{uuid.uuid4().hex}{extension}").resolve()
    if target_path != UPLOAD_ROOT and UPLOAD_ROOT not in target_path.parents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upload path",
        )

    target_dir.mkdir(parents=True, exist_ok=True)
    target_path.write_bytes(content)

    document = Document(
        application_id=application.id,
        doc_type="contract",
        file_path=str(target_path),
        status="uploaded",
    )
    db.add(document)

    if application.status == "new":
        application.status = "audit"
        db.add(
            StatusHistory(
                application_id=application.id,
                status="audit",
                comment="Document uploaded, application moved to audit",
                changed_by=current_user.id,
            )
        )

    db.commit()
    db.refresh(document)
    return document


@router.post("/{application_id}/submit", response_model=ApplicationOut)
async def submit_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Application:
    """Move an owned application into audit after documents are attached.

    Requires at least one uploaded document, records the transition in the
    status history and notifies the admin chat.
    """
    application = db.execute(
        select(Application)
        .where(
            Application.id == application_id,
            Application.user_id == current_user.id,
        )
        .options(selectinload(Application.documents))
    ).scalar_one_or_none()

    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    docs = list(application.documents)
    if not docs:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Attach at least one document before submitting",
        )

    if application.status != "audit":
        application.status = "audit"
        db.add(
            StatusHistory(
                application_id=application.id,
                status="audit",
                comment=f"Client submitted {len(docs)} document(s) for review",
                changed_by=current_user.id,
            )
        )
        db.commit()
        db.refresh(application)

    text = (
        f"📄 Новые документы на аудит (Заявка #{application.id})\n"
        f"Клиент: {current_user.full_name or '—'} ({current_user.email})\n"
        f"Кредит: {application.credit_type or '—'} / "
        f"{application.bank or '—'} / "
        f"{application.loan_amount or '—'}\n"
        f"Загружено файлов: {len(docs)} шт.\n"
        f"Ссылка: {settings.SITE_URL}/admin"
    )
    await send_admin_notification(text)

    return application


def _get_accessible_application(
    db: Session, application_id: int, current_user: User
) -> Application:
    """Return the application if the current user owns it or is staff.

    Access is granted to the owner plus users holding the "admin" or "manager"
    role. A missing or unauthorized application yields 404 to avoid leaking
    whether an id exists.
    """
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    roles = _user_role_codes(current_user)
    if application.user_id != current_user.id and not ({"admin", "manager"} & roles):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    return application


@router.get("/{application_id}/messages", response_model=list[MessageOut])
def list_application_messages(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Message]:
    """Return the chat history for an application the user may access.

    The list is empty when the application has no messages yet.
    """
    _get_accessible_application(db, application_id, current_user)

    return list(
        db.execute(
            select(Message)
            .where(Message.application_id == application_id)
            .order_by(Message.created_at.asc(), Message.id.asc())
        )
        .scalars()
        .all()
    )


@router.post(
    "/{application_id}/messages",
    response_model=MessageOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_application_message(
    application_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Message:
    """Append a client message to the application chat and notify the admin."""
    application = _get_accessible_application(db, application_id, current_user)

    message = Message(
        application_id=application.id,
        sender_id=current_user.id,
        channel="lk",
        text=payload.text,
    )
    db.add(message)
    db.commit()
    db.refresh(message)

    text = (
        f"💬 Новое сообщение по заявке #{application.id}\n"
        f"Клиент: {current_user.full_name or '—'} ({current_user.email})\n"
        f"{payload.text}\n"
        f"Ссылка: {settings.SITE_URL}/admin"
    )
    await send_admin_notification(text)

    return message


@router.post(
    "/{application_id}/callback",
    response_model=MessageOut,
    status_code=status.HTTP_201_CREATED,
)
async def request_callback(
    application_id: int,
    payload: CallbackRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Message:
    """Save the phone number, log a chat message and notify the admin.

    The phone is persisted on the user profile and a system message describing
    the callback request is written into the application chat.
    """
    application = _get_accessible_application(db, application_id, current_user)

    current_user.phone = payload.phone
    db.add(current_user)

    message = Message(
        application_id=application.id,
        sender_id=current_user.id,
        channel="lk",
        text=f"Заказан обратный звонок на номер {payload.phone}",
    )
    db.add(message)
    db.commit()
    db.refresh(message)

    text = (
        f"📞 Заказан обратный звонок (Заявка #{application.id})\n"
        f"Клиент: {current_user.full_name or '—'} ({current_user.email})\n"
        f"Телефон: {payload.phone}\n"
        f"Ссылка: {settings.SITE_URL}/admin"
    )
    await send_admin_notification(text)

    return message
