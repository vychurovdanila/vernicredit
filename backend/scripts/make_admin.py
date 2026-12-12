# -*- coding: utf-8 -*-
"""CLI: grant the "admin" role to a user.

Usage (from the backend directory):
    python scripts/make_admin.py <email>

The script is idempotent: the role row is created only when missing and the
role is assigned only when the user does not already hold it.
"""

from __future__ import annotations

import sys
from pathlib import Path

# Allow running as a plain script: ensure the backend root is importable so the
# ``app`` package resolves regardless of the current working directory.
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import select  # noqa: E402

from app.db.session import SessionLocal  # noqa: E402
from app.models.user import Role, User, UserRole  # noqa: E402

ADMIN_ROLE_CODE = "admin"


def make_admin(email: str) -> int:
    """Assign the admin role to the user with ``email``. Returns an exit code."""
    db = SessionLocal()
    try:
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if user is None:
            print(f"ERROR: user with email {email!r} not found")
            return 1

        role = db.execute(
            select(Role).where(Role.code == ADMIN_ROLE_CODE)
        ).scalar_one_or_none()
        if role is None:
            role = Role(code=ADMIN_ROLE_CODE, title="Administrator")
            db.add(role)
            db.flush()
            print(f"Created role {ADMIN_ROLE_CODE!r}")

        existing = db.execute(
            select(UserRole).where(
                UserRole.user_id == user.id,
                UserRole.role_id == role.id,
            )
        ).scalar_one_or_none()
        if existing is not None:
            print(f"User {email!r} already has the {ADMIN_ROLE_CODE!r} role")
            return 0

        db.add(UserRole(user_id=user.id, role_id=role.id))
        db.commit()
        print(f"Granted {ADMIN_ROLE_CODE!r} role to {email!r}")
        return 0
    finally:
        db.close()


def main() -> int:
    """Entry point: validate CLI arguments and run ``make_admin``."""
    if len(sys.argv) != 2:
        print("Usage: python scripts/make_admin.py <email>")
        return 2
    return make_admin(sys.argv[1])


if __name__ == "__main__":
    raise SystemExit(main())
