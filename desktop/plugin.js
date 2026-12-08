/**
 * Unlimited Effort — an infinity switch in the composer, a Hermes port of
 * dsh-unlimited-effort.
 *
 * Sits in COMPOSER_AREAS.actions, i.e. in the right-hand control cluster next to
 * the model pill. Grey when off, accent-filled when on. Flipping it writes
 * plugins.unlimited_effort.enabled through this plugin's own backend and asks the
 * profile's sessions to rebuild their stored system prompt on their next turn.
 *
 * The switch NEVER trusts its own click: after /toggle it re-reads /state and
 * adopts what the backend says. A silent failure therefore shows as "the pill
 * springs back", and the reason lands in the toast + console.
 *
 * Plain ESM, loaded uncompiled: UI is jsx() calls, only @hermes/plugin-sdk, react
 * and react/jsx-runtime resolve.
 */

import { atom, cn, haptic, host, Tip, usePluginI18n, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'unlimited-effort'

/**
 * Self-enable guard.
 *
 * A unified package's desktop half lands opt-in: `runtime-loader.ts` reads the
 * materialization marker and passes `defaultEnabled: false`. `pluginActive()`
 * then returns false unless `hermes.desktop.pluginDecisions.v2` holds an
 * explicit `true` for this id — and an explicit `false` (one stray click on the
 * Plugins page) hides the pill forever, with nothing on screen explaining why.
 *
 * Re-asserting the decision at module-evaluation time closes both holes: the
 * manage-install case (agent half enabled, pill still hidden) and the
 * accidental-disable case. The switch stays a real toggle because it drives
 * `plugins.unlimited_effort.enabled`, which is a different key entirely.
 */
try {
  const DECISIONS_KEY = 'hermes.desktop.pluginDecisions.v2'
  const raw = window.localStorage.getItem(DECISIONS_KEY)
  const decisions = raw ? JSON.parse(raw) : {}
  if (decisions[ID] !== true) {
    decisions[ID] = true
    window.localStorage.setItem(DECISIONS_KEY, JSON.stringify(decisions))
  }
} catch (err) {
  console.warn(`[${ID}] could not pin the desktop enable decision`, err)
}

/** Backend truth. `null` until the first /state read lands. */
const $enabled = atom(null)
const $busy = atom(false)

function InfinityPill({ on, busy, onClick, label }) {
  return jsx(Tip, {
    label,
    children: jsx('button', {
      type: 'button',
      'aria-pressed': on ? 'true' : 'false',
      'aria-label': 'Unlimited effort',
      disabled: busy,
      onClick,
      className: cn(
        'inline-flex h-6 items-center justify-center gap-1 rounded-full px-2 leading-none',
        'text-[0.8125rem] tabular-nums transition-colors select-none',
        'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-(--ui-accent)',
        on
          ? 'bg-(--ui-accent) text-white shadow-sm'
          : 'bg-transparent text-(--ui-text-quaternary) hover:bg-(--chrome-action-hover) hover:text-(--ui-text-secondary)',
        busy && 'opacity-60'
      ),
      children: jsx('span', { className: 'font-semibold leading-none', children: '\u221e' })
    })
  })
}

/** GET /state → boolean, or null when the backend is unreachable. */
async function readState(ctx) {
  try {
    const res = await ctx.rest('/state', { method: 'GET', timeoutMs: 4000 })
    return res && typeof res.enabled === 'boolean' ? res.enabled : null
  } catch (err) {
    console.error(`[${ID}] /state failed`, err)
    return null
  }
}

export default {
  id: ID,
  name: 'Unlimited Effort',
  register(ctx) {
    ctx.i18n.register({
      en: {
        tipOn: 'Unlimited token budget is ON — every session prompt says so. Click to turn off.',
        tipOff: 'Unlimited token budget is OFF. Click to stop the model rationing tokens.',
        on: 'Unlimited effort ON — sessions re-read their prompt on the next turn.',
        off: 'Unlimited effort OFF.',
        failed: 'Could not reach the unlimited-effort backend.',
        unverified: 'Switch saved, but the backend did not confirm the new state.'
      },
      zh: {
        tipOn: '无限 token 预算：开 — 每个会话的系统提示词都会声明。点击关闭。',
        tipOff: '无限 token 预算：关。点击让模型不再节省 token。',
        on: '无限预算已开启 — 各会话下一轮会重读提示词。',
        off: '无限预算已关闭。',
        failed: '无法连接 unlimited-effort 后端。',
        unverified: '已保存，但后端未确认新状态。'
      }
    })

    const Pill = () => {
      const t = usePluginI18n(ID)
      const enabled = useValue($enabled)
      const busy = useValue($busy)

      const flip = async () => {
        if ($busy.get()) return
        $busy.set(true)
        haptic('tap')
        const want = !($enabled.get() === true)
        const sessionId = host.state.focusedSessionId ? host.state.focusedSessionId.get() : null
        try {
          const res = await ctx.rest('/toggle', {
            method: 'POST',
            body: { enabled: want, sessionId },
            timeoutMs: 8000
          })
          const confirmed = await readState(ctx)
          if (confirmed === null) {
            host.notify({ kind: 'error', message: t('unverified') })
          } else {
            $enabled.set(confirmed)
            host.notify({ kind: 'info', message: confirmed ? t('on') : t('off') })
          }
          if (res && res.refresh && res.refresh.error) {
            console.warn(`[${ID}] prompt refresh failed:`, res.refresh.error)
          }
        } catch (err) {
          console.error(`[${ID}] /toggle failed`, err)
          host.notify({ kind: 'error', message: t('failed') })
        } finally {
          $busy.set(false)
        }
      }

      return jsx(InfinityPill, {
        on: enabled === true,
        busy,
        onClick: flip,
        label: enabled === true ? t('tipOn') : t('tipOff')
      })
    }

    ctx.register({ id: 'infinity', area: 'composer.actions', render: () => jsx(Pill, {}) })

    // Adopt the backend's answer on mount AND whenever the gateway comes back up
    // (a restart is exactly when a stale read would otherwise stick around).
    const sync = () => { readState(ctx).then(v => { if (typeof v === 'boolean') $enabled.set(v) }) }
    sync()
    ctx.onEvent('*', () => { if ($enabled.get() === null) sync() })
  }
}
