/**
 * External destinations this site links to.
 *
 * Single source of truth: the shell and the landing page both point at these,
 * and a second copy is how a link silently goes stale. The ecosystem is more
 * than one repository, so the footer lists them rather than promoting a single
 * URL — the editor plugins are where the data comes from, the server is where
 * it lands, and this dashboard is where it is read.
 */

export interface EcosystemRepo {
  /** Repository name, shown as the link label */
  name: string
  /** Canonical GitHub URL */
  url: string
  /** Catalogue key for that line, so the role follows the interface language. */
  roleKey: string
  /** SPDX identifier of the repository's licence */
  licence: 'Apache-2.0' | 'MIT'
}

export const ECOSYSTEM_REPOS: readonly EcosystemRepo[] = [
  {
    name: 'code-time-tracker',
    url: 'https://github.com/AhogeK/code-time-tracker',
    roleKey: 'landing.repos.tracker',
    licence: 'Apache-2.0',
  },
  {
    name: 'code-time-tracker-vscode',
    url: 'https://github.com/AhogeK/code-time-tracker-vscode',
    roleKey: 'landing.repos.vscode',
    licence: 'MIT',
  },
  {
    name: 'ctt-server',
    url: 'https://github.com/AhogeK/ctt-server',
    roleKey: 'landing.repos.server',
    licence: 'MIT',
  },
  {
    name: 'ctt-web',
    url: 'https://github.com/AhogeK/ctt-web',
    roleKey: 'landing.repos.web',
    licence: 'MIT',
  },
]

/**
 * The JetBrains plugin's Marketplace listing — the primary install entry.
 * Verified against the Marketplace API (`searchPlugins?search=Code Time Tracker`
 * → xmlId `com.ahogek.code-time-tracker`).
 */
export const JETBRAINS_INSTALL_URL = 'https://plugins.jetbrains.com/plugin/29379'

/**
 * The VS Code extension's Marketplace listing. The extension is a pre-release and
 * shares the SQLite database the JetBrains plugin creates.
 */
export const VSCODE_INSTALL_URL = 'https://marketplace.visualstudio.com/items?itemName=AhogeK.code-time-tracker-vscode'

/**
 * The project's support channels — the same three the plugins' own settings screens list,
 * so the landing page and the footer cannot drift from the product. Donations are voluntary
 * and carry no privileges; the software itself is free in every part.
 */
export interface SupportChannel {
  /** Stable key for rendering and tests */
  id: string
  /** Link label */
  label: string
  /** Where the channel lives */
  url: string
}

export const SUPPORT_CHANNELS: readonly SupportChannel[] = [
  {
    id: 'kofi',
    label: 'Ko-fi',
    url: 'https://ko-fi.com/ahogek',
  },
  {
    id: 'afdian',
    label: 'Afdian',
    url: 'https://afdian.com/a/AhogeK',
  },
  {
    id: 'solana',
    label: 'Solana',
    url: 'https://solscan.io/account/55XnqvGKwH6LamJB7tSwUbrmJikEU2zwP3k1FjsdyEys',
  },
]
