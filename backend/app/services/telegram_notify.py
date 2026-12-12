# -*- coding: utf-8 -*-
"""Telegram admin notifications.

Fire-and-forget helper that posts a short message to the configured admin
chat. When Telegram is not configured (no bot token or chat id) the function
returns silently so the main request is never affected.
"""

from __future__ import annotations

import logging

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

# Telegram Bot API endpoint; the token is interpolated at call time.
_TELEGRAM_API_BASE = "https://api.telegram.org"
_REQUEST_TIMEOUT_SECONDS = 5.0


async def send_admin_notification(text: str) -> None:
    """Send ``text`` to the admin Telegram chat, never raising on failure.

    Silently returns when the bot token or admin chat id is not configured,
    and swallows any network/API error so the calling request always succeeds.
    """
    token = settings.TELEGRAM_BOT_TOKEN
    chat_id = settings.TELEGRAM_ADMIN_CHAT_ID
    if not token or not chat_id:
        return

    url = f"{_TELEGRAM_API_BASE}/bot{token}/sendMessage"
    payload = {"chat_id": chat_id, "text": text, "parse_mode": "HTML"}

    try:
        async with httpx.AsyncClient(timeout=_REQUEST_TIMEOUT_SECONDS) as client:
            await client.post(url, json=payload)
    except Exception:  # noqa: BLE001 - notifications must never break the request
        logger.warning("Failed to send Telegram admin notification", exc_info=True)
