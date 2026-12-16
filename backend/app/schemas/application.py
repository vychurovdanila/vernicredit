# -*- coding: utf-8 -*-
"""Pydantic schemas for applications and documents (T-005)."""

from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class DraftAuditCreate(BaseModel):
    """Public payload for POST /api/applications/draft.

    The express-audit form is filled in before the user has an account, so every
    field carries a sane default to keep the funnel frictionless.
    """

    credit_type: Literal["auto", "consumer", "card"] = "auto"
    bank: str = Field(default="other", min_length=1, max_length=100)
    # Upper bound guards against absurd inputs; 50M is well above the retail range.
    loan_amount: Decimal = Field(default=Decimal("500000"), gt=0, le=50_000_000)
    utm_source: str | None = None


class DocumentOut(BaseModel):
    """Public representation of an uploaded document.

    ``file_path`` is intentionally omitted: the on-disk location is an internal
    detail and must never be exposed to clients.
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    doc_type: str
    status: str
    uploaded_at: datetime


class ApplicationOut(BaseModel):
    """Public representation of an application with its documents."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    draft_token: str | None = None
    credit_type: str | None = None
    bank: str | None = None
    loan_amount: Decimal | None = None
    status: str
    pre_return_min: Decimal | None = None
    pre_return_max: Decimal | None = None
    final_percent: Decimal | None = None
    total_returned: Decimal | None = None
    total_commission: Decimal | None = None
    created_at: datetime
    documents: list[DocumentOut] = Field(default_factory=list)


class AdminApplicationOut(ApplicationOut):
    """Admin representation of an application enriched with client details."""

    user_email: str | None = None
    user_name: str | None = None


class AdminApplicationUpdate(BaseModel):
    """Payload for PATCH /api/admin/applications/{application_id}.

    Every field is optional: only the provided ones are applied by the router.
    """

    status: str | None = Field(default=None, max_length=32)
    final_percent: Decimal | None = Field(default=None, ge=0)
    total_returned: Decimal | None = Field(default=None, ge=0)
    total_commission: Decimal | None = Field(default=None, ge=0)
    comment: str | None = Field(default=None, max_length=2000)


class MessageCreate(BaseModel):
    """Payload for POST /api/applications/{application_id}/messages."""

    text: str = Field(min_length=1, max_length=4000)


class MessageOut(BaseModel):
    """Public representation of a single chat message."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    application_id: int
    sender_id: int | None = None
    channel: str
    text: str
    created_at: datetime


class AdminClientOut(BaseModel):
    """Admin representation of a registered client with application stats."""

    id: int
    email: str
    full_name: str | None = None
    phone: str | None = None
    created_at: datetime
    applications_count: int = 0
    total_returned: Decimal | None = None


class CallbackRequest(BaseModel):
    """Payload for POST /api/applications/{application_id}/callback."""

    phone: str = Field(min_length=3, max_length=32)
