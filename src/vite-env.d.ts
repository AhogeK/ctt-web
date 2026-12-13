/// <reference types="vite-plus/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  /** Contact address a deployment publishes in its privacy notice; unset means "not published". */
  readonly VITE_OPERATOR_CONTACT?: string
  /** `package.json` version, injected by the Vite config so an event can name the build. */
  readonly VITE_APP_VERSION: string
  /** Short commit SHA, injected by the Vite config; empty when the build had no Git checkout. */
  readonly VITE_COMMIT_SHA: string
  /** Sentry DSN. A public client key; unset deliberately disables error reporting. */
  readonly VITE_SENTRY_DSN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
