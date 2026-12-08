# unlimited-effort

An infinity switch for the Hermes desktop composer, plus the agent-side system prompt
section behind it. While it is on, every session's system prompt states that the token
budget is unlimited, so the model stops rationing output, truncating reasoning, or
stopping early to "save tokens".

A Hermes port of [`dsh-unlimited-effort`](https://github.com/lizilong1993/dsh-unlimited-effort).

## What it does

- **Agent half** (`__init__.py`) registers one plugin system prompt section. When
  `plugins.unlimited_effort.enabled` is true it renders a sentence telling the model its
  budget is unlimited. Empty/false renders nothing.
- **Backend** (`dashboard/plugin_api.py`) mounts `/api/plugins/unlimited-effort/state`
  and `/toggle`. `GET /state` reports the current value; `POST /toggle {enabled}` writes
  `plugins.unlimited_effort.enabled` to `config.yaml` and asks continuing sessions to
  rebuild their stored prompt on their next turn.
- **Desktop half** (`desktop/plugin.js`) renders an `infinity` pill at the left edge of the
  composer's action cluster — the right-hand control row, before the model pill. Grey when
  off, accent-filled when on. It never trusts its own click: after `/toggle` it re-reads
  `/state` and adopts whatever the backend says, so a failure shows as the pill springing
  back plus a toast.

State has exactly one home: `plugins.unlimited_effort.enabled` in `config.yaml`. The
switch, the CLI, and the prompt renderer all read that one key.

## Install

```bash
hermes plugins install <this-repo> --enable
```

Or, from the desktop app: **Settings > Plugins** and install from the repo URL.

A unified package's desktop half is opt-in at the SDK level (`runtime-loader.ts` reads the
materialization marker as `defaultEnabled: false`, so a managed install lands with the pill
hidden). `desktop/plugin.js` closes that hole itself: at module-evaluation time it
re-asserts `hermes.desktop.pluginDecisions.v2[unlimited-effort] = true`, which is the
desktop app's own enable switch. The pill therefore appears on the first start after
install, and stays visible even if it is ever clicked off from the Plugins inventory page.

That decision is a *different* key from `plugins.unlimited_effort.enabled`, so the ∞ switch
remains a real toggle: the guard only ensures the pill is shown, never that it is on.

The desktop half is materialized into `~/.hermes/desktop-plugins/unlimited-effort/`
on the next app start. If a hand-made, marker-less folder of the same name already
exists with a *different* `plugin.js`, the app treats it as the user's own plugin and
skips the copy; delete it once and restart.

## Use

Click the infinity glyph: right-hand control row of the composer, immediately left of the
model pill (`Company Auto` / `Ultra-Max`). A solid accent disc reading **∞** means on.

- **On (blue)**: session prompts carry the unlimited-budget notice.
- **Off (grey)**: they do not.

The composer switch needs the desktop app. The agent half works headless; the CLI
equivalent of the switch is:

```bash
hermes plugins config unlimited-effort            # interactive
hermes config set plugins.unlimited_effort.enabled false
hermes config set plugins.unlimited_effort.text "your own sentence"
```

## Timing

Hermes freezes the system prompt into a session at session start. Flipping the switch
calls `request_prompt_refresh`, so continuing sessions rebuild their prompt on their next
turn instead of at the next session. Each rebuilt session pays one prompt-cache miss. That
is the documented cost, and it is deliberate: re-reading config on every request would
break prompt caching for every turn.

So: **new sessions pick the change up immediately; an already-running session picks it up
on its next turn.**

## Uninstall

```bash
hermes plugins uninstall unlimited-effort
```

## Layout

```
plugin.yaml                  agent manifest (config_keys + config_schema)
__init__.py                  the system prompt section
dashboard/
  manifest.json              dashboard half manifest
  plugin_api.py              /state and /toggle
desktop/                     desktop half, materialized into desktop-plugins/ at start
  plugin.js
  plugin.json
```

`desktop/` must be a subdirectory, not the repo root: the loader probes `.` before
`desktop`, so a `plugin.js` at the root would publish the whole package (including the
agent manifest) as a desktop plugin.

## License

MIT
