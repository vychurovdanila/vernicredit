# -*- coding: utf-8 -*-
"""Admin CRM API (T-006): manage applications and download client documents.

Every route is guarded by ``require_admin_or_manager``. Document downloads are
confined to ``storage/uploads`` under the backend root and validated with
``Path.resolve`` to block path-traversal attempts.
"""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_db, require_admin_or_manager
from app.models.application import Application, StatusHistory
from app.models.communication import Message
from app.models.document import Document
from app.models.user import User
from app.schemas.application import (
    AdminApplicationOut,
    AdminApplicationUpdate,
    AdminClientOut,
    MessageCreate,
    MessageOut,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])

# Uploads live under <backend>/storage/uploads. Resolved from this module's
# location so the path never depends on the process working directory.
BACKEND_ROOT = Path(__file__).resolve().parents[2]
UPLOAD_ROOT = (BACKEND_ROOT / "storage" / "uploads").resolve()

_STATUS_HISTORY_DEFAULT_COMMENT = "Status updated by manager"


def _is_within_upload_root(path: Path) -> bool:
    """Return True when ``path`` is strictly inside UPLOAD_ROOT."""
    resolved = path.resolve()
    return resolved == UPLOAD_ROOT or UPLOAD_ROOT in resolved.parents


def _build_admin_out(application: Application) -> AdminApplicationOut:
    """Attach client details to the application for the admin representation."""
    schema = AdminApplicationOut.model_validate(application)
    user = application.user
    if user is not None:
        schema.user_email = user.email
        schema.user_name = user.full_name
    return schema


@router.get("/applications", response_model=list[AdminApplicationOut])
def list_applications(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_or_manager),
) -> list[AdminApplicationOut]:
    """Return all applications (optionally filtered by status), newest first."""
    stmt = (
        select(Application)
        .options(
            selectinload(Application.documents),
            selectinload(Application.user),
        )
        .order_by(Application.created_at.desc())
    )
    if status_filter is not None:
        stmt = stmt.where(Application.status == status_filter)

    applications = db.execute(stmt).scalars().all()
    return [_build_admin_out(application) for application in applications]


@router.patch("/applications/{application_id}", response_model=AdminApplicationOut)
def update_application(
    application_id: int,
    payload: AdminApplicationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_or_manager),
) -> AdminApplicationOut:
    """Update an application's status, sums and percentage; log status changes."""
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    if payload.final_percent is not None:
        application.final_percent = payload.final_percent
    if payload.total_returned is not None:
        application.total_returned = payload.total_returned
    if payload.total_commission is not None:
        application.total_commission = payload.total_commission

    if payload.status is not None and payload.status != application.status:
        application.status = payload.status
        db.add(
            StatusHistory(
                application_id=application.id,
                status=payload.status,
                comment=payload.comment or _STATUS_HISTORY_DEFAULT_COMMENT,
                changed_by=current_user.id,
            )
        )

    db.commit()
    db.refresh(application)
    return _build_admin_out(application)


@router.get("/documents/{document_id}/download")
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_or_manager),
) -> FileResponse:
    """Stream a stored document after confirming it stays inside the upload root."""
    document = db.get(Document, document_id)
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )

    stored_path = Path(document.file_path).resolve()
    if not _is_within_upload_root(stored_path) or not stored_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document file not found",
        )

    return FileResponse(
        path=str(stored_path),
        filename=stored_path.name,
        media_type="application/octet-stream",
    )


@router.get(
    "/applications/{application_id}/messages",
    response_model=list[MessageOut],
)
def list_application_messages(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_or_manager),
) -> list[MessageOut]:
    """Return all chat messages for an application in chronological order."""
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    stmt = (
        select(Message)
        .where(Message.application_id == application_id)
        .order_by(Message.created_at.asc())
    )
    messages = db.execute(stmt).scalars().all()
    return list(messages)


@router.post(
    "/applications/{application_id}/messages",
    response_model=MessageOut,
    status_code=status.HTTP_201_CREATED,
)
def create_application_message(
    application_id: int,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_or_manager),
) -> MessageOut:
    """Persist a manager reply on the application chat thread."""
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )

    message = Message(
        application_id=application_id,
        sender_id=current_user.id,
        channel="admin",
        text=payload.text.strip(),
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


@router.get("/clients", response_model=list[AdminClientOut])
def list_clients(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin_or_manager),
) -> list[AdminClientOut]:
    """Return every registered user with aggregate application stats."""
    applications_count = func.count(Application.id).label("applications_count")
    total_returned = func.coalesce(func.sum(Application.total_returned), 0).label(
        "total_returned"
    )

    stmt = (
        select(User, applications_count, total_returned)
        .outerjoin(Application, Application.user_id == User.id)
        .group_by(User.id)
        .order_by(User.created_at.desc())
    )

    rows = db.execute(stmt).all()
    return [
        AdminClientOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            phone=user.phone,
            created_at=user.created_at,
            applications_count=count,
            total_returned=returned,
        )
        for user, count, returned in rows
    ]
