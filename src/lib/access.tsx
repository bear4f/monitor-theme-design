import { createContext, useContext } from "react"

import { fields } from "@/lib/config"

/**
 * What the page draws for whoever is looking at it. A signed-in admin has all
 * of it; an anonymous visitor has what the site's theme settings grant, which
 * by default is the round trips and the list.
 *
 * This decides what is drawn, not what is sent: `/api/nodes` answers an
 * anonymous caller with the same figures either way, and only the hub can
 * withhold them. Read theme-dev.md, "设置管显示，不管权限".
 */
export type Access = {
  /** The four cards an expanded row opens into, and what repeats them in a node's heading. */
  overview: boolean
  /** The chart page's CPU, memory, network and disk panels. */
  charts: boolean
  /** The list's live columns and the totals above them. */
  metrics: boolean
  /** How much each node has moved: the list's column and period and lifetime totals, and the overview's traffic card. */
  traffic: boolean
  /** When a node's term ends, in the list's column and on the overview's last card. */
  expiry: boolean
  /** The bill page: what the nodes cost and when each is next paid for. */
  bill: boolean
}

const FULL: Access = { overview: true, charts: true, metrics: true, traffic: true, expiry: true, bill: true }

const KEYS: Record<keyof Access, string> = {
  overview: "guest_overview",
  charts: "guest_charts",
  metrics: "guest_metrics",
  traffic: "guest_traffic",
  expiry: "guest_expiry",
  bill: "guest_bill",
}

// The manifest's own defaults, for the frames before the saved settings arrive
// and for a hub that has none: a visitor is never shown more than the defaults
// grant while the answer is on its way.
const DEFAULTS = Object.fromEntries(fields.map((f) => [f.key, f.default]))

export function resolveAccess(authed: boolean, config: Record<string, unknown> | null): Access {
  if (authed) return FULL
  const granted = (key: string) => (config ?? DEFAULTS)[key] === true
  return {
    overview: granted(KEYS.overview),
    charts: granted(KEYS.charts),
    metrics: granted(KEYS.metrics),
    // Granted by default, so the default alone would draw it for a moment on a
    // site that has turned it off: withheld until the settings have answered.
    traffic: config !== null && granted(KEYS.traffic),
    expiry: granted(KEYS.expiry),
    bill: granted(KEYS.bill),
  }
}

const AccessContext = createContext<Access>(FULL)

export const AccessProvider = AccessContext.Provider

export function useAccess() {
  return useContext(AccessContext)
}
