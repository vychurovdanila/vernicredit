# -*- coding: utf-8 -*-
"""Pydantic schemas for authentication (T-004)."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    """Payload for POST /api/auth/register."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)
    # Personal data processing consent. Kept optional so existing clients
    # keep working; defaults to True when omitted.
    consent_pd: bool = True


class UserLogin(BaseModel):
    """Payload for POST /api/auth/login."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class Token(BaseModel):
    """Issued access token response."""

    access_token: str
    token_type: str = "bearer"


class UserProfileUpdate(BaseModel):
    """Payload for PATCH /api/auth/me.

    Both fields are optional: only the provided ones are applied by the router.
    """

    full_name: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=32)


class UserResponse(BaseModel):
    """Public user representation. Never exposes the password hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str | None = None
    roles: list[str] = Field(default_factory=list)
