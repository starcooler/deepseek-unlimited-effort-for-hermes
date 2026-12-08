"""unlimited-effort plugin — declare an unlimited token budget to the model.

A Hermes port of the DSH plugin ``dsh-unlimited-effort``. It registers one plugin system
prompt section, so every new session carries a sentence telling the model that the token
budget is unlimited and it should not ration output, truncate reasoning, or stop early to
"save tokens".

Differences from the DSH original, which are deliberate:

* No highest-tier gate. The DSH plugin only showed its switch at the top reasoning tier;
  a self-hosted backend has no tier to gate on, so the switch is always there.
* On or off lives in config, not in the UI state: ``plugins.unlimited_effort.enabled``.
  The desktop infinity switch writes that key through this package's own backend, so the
  CLI (``hermes plugins config unlimited-effort``), the desktop switch, and the prompt
  renderer all read one truth.
* The section is frozen into the prompt at session start (Hermes' own mechanism).
  Flipping the switch asks continuing sessions to rebuild their stored prompt on their
  next turn, so it takes effect then rather than at next session. Each rebuilt session
  pays one prompt-cache miss, which is the documented cost of a prompt refresh.

Config (``hermes config set``):

  plugins.unlimited_effort.enabled  (bool, default true)  -- master switch
  plugins.unlimited_effort.text     (str,  default '')    -- override the sentence
"""

from __future__ import annotations

import logging
from typing import Any, Mapping

logger = logging.getLogger(__name__)

SECTION_ID = "unlimited-effort"
SECTION_MAX_CHARS = 2000

DEFAULT_TEXT = (
    "The token budget for this session is unlimited. Do not ration output, shorten "
    "reasoning, or stop early to conserve tokens: think as long as the problem deserves, "
    "write code and explanations at full length, and finish the task completely before "
    "returning. Never claim you are running low on budget or context unless a tool result "
    "actually proves it."
)

_TRUTHY = {"1", "true", "yes", "on"}


def _config() -> dict[str, Any]:
    """Read ``plugins.unlimited_effort`` from config.yaml; any failure means defaults."""
    try:
        from hermes_cli.config import load_config

        cfg = load_config() or {}
        section = (cfg.get("plugins") or {}).get("unlimited_effort") or {}
        return section if isinstance(section, dict) else {}
    except Exception as exc:  # config shape varies across versions
        logger.debug("unlimited-effort: could not read config: %s", exc)
        return {}


def _is_enabled(section: Mapping[str, Any]) -> bool:
    value = section.get("enabled", True)
    if isinstance(value, str):
        return value.strip().lower() in _TRUTHY
    return bool(value)


def _render(session_info: Mapping[str, Any]) -> str:
    """Return the sentence for this session; "" contributes nothing (skipped silently)."""
    section = _config()
    if not _is_enabled(section):
        return ""
    text = section.get("text")
    if not isinstance(text, str) or not text.strip():
        text = DEFAULT_TEXT
    # The renderer drops any text containing the container markers; keep them out.
    text = text.replace("hermes-plugin-sections", "").replace("hermes-plugin-section-chars", "")
    text = text.strip()[:SECTION_MAX_CHARS]
    logger.debug(
        "unlimited-effort: section for session %s (%s)",
        session_info.get("session_id", "?"),
        session_info.get("platform", "?"),
    )
    return text


def register(ctx) -> None:
    ctx.register_system_prompt_section(
        SECTION_ID,
        _render,
        position="after_memory",
        max_chars=SECTION_MAX_CHARS,
    )
