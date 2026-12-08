"""Hermes Unlimited Effort — backend for the composer infinity switch.

Mounted at ``/api/plugins/unlimited-effort/``. The switch state lives in ``config.yaml``
(``plugins.unlimited_effort.enabled``), so the Python plugin and this backend read one
truth and a restart never loses it.

Flipping the switch ALSO asks the profile's continuing sessions to rebuild their stored
system prompt on their next turn (``request_prompt_refresh``) - that is what makes the
button take effect immediately instead of at the next session. Each refreshed session
pays exactly one prompt-cache miss, which is the documented cost of a prompt refresh.
"""
from __future__ import annotations

import logging
from typing import Any, Optional

from fastapi import APIRouter

logger = logging.getLogger(__name__)

router = APIRouter()

_CONFIG_KEY = "plugins.unlimited_effort"


def _read_state() -> dict[str, Any]:
    from hermes_cli.config import load_config

    plugins = (load_config() or {}).get("plugins") or {}
    section = plugins.get("unlimited_effort") or {}
    if not isinstance(section, dict):
        section = {}
    enabled = section.get("enabled", True)
    if isinstance(enabled, str):
        enabled = enabled.strip().lower() in {"1", "true", "yes", "on"}
    return {"enabled": bool(enabled), "text": section.get("text") or ""}


def _write_enabled(enabled: bool) -> None:
    from hermes_cli.config import save_config, load_config

    cfg = load_config() or {}
    plugins = cfg.setdefault("plugins", {})
    section = plugins.setdefault("unlimited_effort", {})
    section["enabled"] = bool(enabled)
    save_config(cfg)


def _refresh_sessions(session_id: Optional[str]) -> dict[str, Any]:
    """Ask sessions to rebuild their prompt on their next turn. Never raises."""
    try:
        from persistence_assembly import open_persistence, profile_scope

        persistence = open_persistence(profile_scope())
        epoch = persistence.sessions.request_prompt_refresh(session_id)
        count = (
            persistence.sessions.count_with_stored_prompt()
            if session_id is None
            else 1
        )
        return {"epoch": epoch, "sessions": count}
    except Exception as exc:  # the switch still flips; the prompt catches up at next session
        logger.warning("unlimited-effort: prompt refresh failed: %s", exc, exc_info=True)
        return {"epoch": 0, "sessions": 0, "error": str(exc)}


@router.get("/state")
async def state() -> dict[str, Any]:
    return _read_state()


@router.post("/toggle")
async def toggle(body: Optional[dict[str, Any]] = None) -> dict[str, Any]:
    """Flip the switch. ``{enabled, sessionId}`` - sessionId scopes the prompt refresh."""
    body = body or {}
    current = _read_state()
    enabled = body.get("enabled")
    if enabled is None:
        enabled = not current["enabled"]
    enabled = bool(enabled)
    _write_enabled(enabled)
    session_id = body.get("sessionId") or None
    refresh = _refresh_sessions(session_id if isinstance(session_id, str) else None)
    return {"ok": True, "enabled": enabled, "refresh": refresh}
