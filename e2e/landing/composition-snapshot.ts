/**
 * Desktop composition baseline. Purpose: the relationship gates in the spec prove the panel is in
 * the right area and that both themes agree — they **cannot** prove both themes did not drift
 * *together*. These numbers close that hole: any change that moves the composition shows up as a
 * per-rect delta.
 *
 * Desktop numbers must stay as they are; the two viewports excepted here (low-height desktop, phone)
 * carry their own acceptance further down instead.
 *
 * Recorded history — a re-record is a deliberate act, not a formality:
 * - 0.53.0 — first baseline. The plane's and panel's horizontal values moved once when the plane's
 *   right edge was aligned to the container's right edge; sizes and every vertical value stayed.
 * - 2026-10-12 (v0.56.0) — re-recorded because the summary cards gained their change lines (a
 *   user-requested feature: the hero preview shows the real product), which makes the plane ~53px
 *   taller and shifts the centred hero up by half of that. The recording state also changed: the
 *   spec now waits for every time-based entrance clock to finish (`settleHero`), because the old
 *   signal — the plane wrapper's opacity — read `1` at mount and measurements slid with load
 *   latency; these numbers are the settled state and are stable across runs.
 * - 2026-12-20 (v0.80.13) — re-recorded because the hero copy names the VS Code extension as a
 *   second editor client and adds its quiet install link below the CTA row: the lead paragraph
 *   wraps one line longer and the link adds a row (~65px in the copy column), moving the CTA row
 *   down and shifting the plane and panel with the taller hero.
 */
export const SNAPSHOT_DESKTOP = {
  900: {
    panel: { top: 202.84, bottom: 528.9, left: 947.66, right: 1310.88, width: 363.22, height: 326.06 },
    plane: { top: 396.43, bottom: 1078.39, left: 680.68, right: 1415.8, width: 735.12, height: 681.96 },
    cta: { top: 487, bottom: 527, left: 24, right: 208.2, width: 184.2, height: 40 },
  },
  1080: {
    panel: { top: 209.44, bottom: 535.5, left: 947.66, right: 1310.88, width: 363.22, height: 326.06 },
    plane: { top: 403.02, bottom: 1084.98, left: 680.68, right: 1415.8, width: 735.12, height: 681.96 },
    cta: { top: 493.59, bottom: 533.59, left: 24, right: 208.2, width: 184.2, height: 40 },
  },
} as const
