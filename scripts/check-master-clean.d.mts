/**
 * Types for the plain-ESM guard beside this file.
 *
 * `scripts/check-master-clean.mjs` stays JavaScript so the guard needs neither type stripping nor
 * a loader hook; the Vite config imports the path list from it so that the published-branch guard
 * and the formatter/linter exclusions cannot name different sets.
 */

/** Top-level paths that belong to the agent workflow, never to the published branch. */
export const AGENT_ONLY_PATHS: readonly string[]
