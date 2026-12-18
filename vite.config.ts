import { defineConfig } from 'vite-plus'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import vueDevTools from 'vite-plugin-vue-devtools'
import { visualizer } from 'rollup-plugin-visualizer'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { VitePWA } from 'vite-plugin-pwa'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'

import { PWA_MANIFEST, PWA_REGISTER_TYPE, createWorkboxOptions } from './src/lib/pwa/pwa-policy'
import { AGENT_ONLY_PATHS } from './scripts/check-master-clean.mjs'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
const packageVersion = JSON.parse(fs.readFileSync(`${rootDir}package.json`, 'utf8')).version as string

/**
 * The checkout that produced the bundle is knowable now and never again at runtime: a static file
 * cannot read Git. The SHA is therefore folded into `import.meta.env` here, where the build runs.
 */
function readShortCommitSha(): string {
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

const commitSha = readShortCommitSha()
const release = commitSha ? `${packageVersion}+${commitSha}` : packageVersion
const isCi = process.env.CI === 'true' || process.env.CI === '1'
const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN?.trim()

// Source maps name internal files, so they are uploaded only from CI, only on a push to master,
// and only with the org token. A local build never uploads, a pull request never uploads unmerged
// code, and a CI run without the secret builds exactly as before.
const sourceMapUploadAllowed = process.env.SENTRY_UPLOAD_SOURCE_MAPS === 'true'
const uploadSourceMaps =
  isCi &&
  sourceMapUploadAllowed &&
  Boolean(sentryAuthToken) &&
  Boolean(process.env.SENTRY_ORG) &&
  Boolean(process.env.SENTRY_PROJECT)
if (isCi && !uploadSourceMaps) {
  console.info(
    '[observability] Sentry source map upload is skipped (requires a push to master and SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT).',
  )
}
if (!isCi && sentryAuthToken) {
  console.info('[observability] Source map upload runs only in CI; this local build uploads nothing.')
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(packageVersion),
    'import.meta.env.VITE_COMMIT_SHA': JSON.stringify(commitSha),
  },
  // Commit hooks belong to simple-git-hooks + lint-staged (see the `lint-staged` block in
  // package.json): the pre-commit hook formats and lints staged `src/**` and e2e spec files, and
  // commitlint checks the message. There is deliberately no `staged` block here — a second
  // staged-file policy writes the same hook file, and the last installer wins, so which files a
  // commit is checked against would depend on install order instead of on this repository.
  fmt: {
    printWidth: 120,
    semi: false,
    singleQuote: true,
    ignorePatterns: [
      '**/dist/**',
      '**/dist-ssr/**',
      '**/coverage/**',
      '.cursor/**',
      // Agent-only paths: these never reach `master`, so their formatting is not this tree's
      // product responsibility — the published branch does not contain them. `.agents/**` and
      // `.claude/**` were already excluded here for that reason; the rest of the list now joins
      // them. `scripts/check-master-clean.mjs` is the one place that says which paths are
      // agent-only, and its list is imported rather than copied, so the two cannot drift apart.
      ...AGENT_ONLY_PATHS,
      // Lane worktrees are separate checkouts; their copies are neither this tree's source nor
      // this tree's formatting responsibility.
      '.worktrees/**',
      // Hand-formatted 3D/auth stylesheet: a formatter pass reflows ~200 lines of multi-line values.
      'src/layouts/AuthLayout.css',
    ],
  },
  lint: {
    plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'vue', 'vitest'],
    categories: {
      correctness: 'error',
    },
    env: {
      browser: true,
      builtin: true,
    },
    ignorePatterns: [
      '**/dist/**',
      '**/dist-ssr/**',
      '**/coverage/**',
      '.cursor/**',
      // The same agent-only paths the formatter skips, for the same reason: they never reach
      // `master`, so their style is not this tree's product responsibility.
      ...AGENT_ONLY_PATHS,
      // Lane worktrees are separate checkouts; linting their copies duplicates this tree's run.
      '.worktrees/**',
    ],
    rules: {
      'no-array-constructor': 'error',
      'typescript/ban-ts-comment': 'error',
      'typescript/no-empty-object-type': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/no-namespace': 'error',
      'typescript/no-require-imports': 'error',
      'typescript/no-unnecessary-type-constraint': 'error',
      'typescript/no-unsafe-function-type': 'error',
      // Length assertions read better and fail with a clearer diff as
      // `expect(x).toHaveLength(n)` than `expect(x.length).toBe(n)`.
      'vitest/prefer-to-have-length': 'error',
      // The IDE's SonarLint reports normalising a parameter into a local (`const x = p ?? y`)
      // as `typescript:S7760`. The equivalent lives here, so the same finding fails the lint
      // pass instead of waiting for someone to read the editor gutter.
      'unicorn/prefer-default-parameters': 'error',
    },
    overrides: [
      {
        files: ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts', '**/*.vue'],
        rules: {
          'constructor-super': 'off',
          'getter-return': 'off',
          'no-class-assign': 'off',
          'no-const-assign': 'off',
          'no-dupe-class-members': 'off',
          'no-dupe-keys': 'off',
          'no-func-assign': 'off',
          'no-import-assign': 'off',
          'no-new-native-nonconstructor': 'off',
          'no-obj-calls': 'off',
          'no-redeclare': 'off',
          'no-setter-return': 'off',
          'no-this-before-super': 'off',
          'no-undef': 'off',
          'no-unreachable': 'off',
          'no-unsafe-negation': 'off',
          'no-var': 'error',
          'no-with': 'off',
          'prefer-const': 'error',
          'prefer-rest-params': 'error',
          'prefer-spread': 'error',
        },
      },
      {
        files: ['e2e/**/*.{test,spec}.{js,ts,jsx,tsx}'],
        rules: {
          'no-empty-pattern': 'off',
          'playwright/consistent-spacing-between-blocks': 'warn',
          // The reading-order specs delegate their assertions to one shared helper, so the rule is
          // told that a call to it counts as an assertion.
          'playwright/expect-expect': ['warn', { assertFunctionNames: ['expect', 'expectBandsInReadingOrder'] }],
          'playwright/max-nested-describe': 'warn',
          'playwright/missing-playwright-await': 'error',
          'playwright/no-conditional-expect': 'warn',
          'playwright/no-conditional-in-test': 'warn',
          'playwright/no-duplicate-hooks': 'warn',
          'playwright/no-duplicate-slow': 'warn',
          'playwright/no-element-handle': 'error',
          'playwright/no-eval': 'warn',
          'playwright/no-focused-test': 'error',
          'playwright/no-force-option': 'warn',
          'playwright/no-nested-step': 'warn',
          'playwright/no-networkidle': 'error',
          'playwright/no-page-pause': 'warn',
          'playwright/no-skipped-test': 'warn',
          'playwright/no-standalone-expect': 'error',
          'playwright/no-unsafe-references': 'error',
          'playwright/no-unused-locators': 'error',
          'playwright/no-useless-await': 'warn',
          'playwright/no-useless-not': 'warn',
          'playwright/no-wait-for-navigation': 'error',
          'playwright/no-wait-for-selector': 'warn',
          'playwright/no-wait-for-timeout': 'error',
          'playwright/prefer-hooks-in-order': 'warn',
          'playwright/prefer-hooks-on-top': 'warn',
          'playwright/prefer-locator': 'warn',
          'playwright/prefer-to-have-count': 'warn',
          'playwright/prefer-to-have-length': 'warn',
          'playwright/prefer-web-first-assertions': 'error',
          'playwright/valid-describe-callback': 'error',
          'playwright/valid-expect': 'error',
          'playwright/valid-expect-in-promise': 'error',
          'playwright/valid-test-tags': 'error',
          'playwright/valid-title': 'error',
        },
        jsPlugins: ['eslint-plugin-playwright'],
      },
      {
        files: ['src/**/__tests__/*.[jt]s?(x)', 'src/**/*.spec.[jt]s?(x)'],
        rules: {
          'vitest/expect-expect': 'error',
          'vitest/no-commented-out-tests': 'error',
          'vitest/no-conditional-expect': 'error',
          'vitest/no-disabled-tests': 'warn',
          'vitest/no-focused-tests': 'error',
          'vitest/no-identical-title': 'error',
          'vitest/no-import-node-test': 'error',
          'vitest/no-interpolation-in-snapshots': 'error',
          'vitest/no-mocks-import': 'error',
          'vitest/no-standalone-expect': 'error',
          'vitest/no-unneeded-async-expect-function': 'error',
          'vitest/prefer-called-exactly-once-with': 'error',
          'vitest/require-local-test-context-for-concurrent-snapshots': 'error',
          'vitest/valid-describe-callback': 'error',
          'vitest/valid-expect': 'error',
          'vitest/valid-expect-in-promise': 'error',
          'vitest/valid-title': 'error',
          'vitest/consistent-test-it': [
            'error',
            {
              fn: 'it',
            },
          ],
          'vitest/prefer-strict-equal': 'warn',
        },
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  plugins: [
    tailwindcss(),
    vue({
      script: {
        fs: {
          fileExists: fs.existsSync,
          readFile: (id: string) => {
            try {
              if (!fs.existsSync(id) || fs.statSync(id).isDirectory()) return ''
              return fs.readFileSync(id, 'utf-8')
            } catch {
              return ''
            }
          },
        },
      },
    }),
    vueDevTools(),
    // Offline support, and nothing more: the worker precaches this build's own files and refuses
    // every other request (see src/lib/pwa/pwa-policy.ts for what that means and why). The app
    // registers the worker itself, so the plugin injects no script into index.html.
    VitePWA({
      registerType: PWA_REGISTER_TYPE,
      injectRegister: false,
      manifest: PWA_MANIFEST,
      workbox: createWorkboxOptions(),
      // Emergency switch, documented in docs/operations.md §2.4. A build with
      // `VITE_PWA_SELF_DESTROY=1` emits a `sw.js` that unregisters itself and deletes its caches on
      // the next start — the only way to take a worker away from a browser that already installed
      // one. `VITE_DISABLE_PWA` alone cannot: it stops registration, and nothing re-visits `sw.js`.
      selfDestroying: process.env.VITE_PWA_SELF_DESTROY === '1',
      // A development server serves modules it translates on demand; there is no built worker, and
      // a stale one would make `pnpm dev` lie about which code is running.
      devOptions: { enabled: false },
    }),
    // `ANALYZE=1 pnpm build-only` writes dist/stats.html; a normal build never constructs the
    // plugin, so the report costs neither time nor an extra file.
    ...(process.env.ANALYZE === '1'
      ? [visualizer({ filename: 'dist/stats.html', gzipSize: true, brotliSize: true })]
      : []),
    ...(uploadSourceMaps
      ? sentryVitePlugin({
          authToken: sentryAuthToken,
          org: process.env.SENTRY_ORG,
          project: process.env.SENTRY_PROJECT,
          release: { name: release },
          sourcemaps: { delete: true },
          // A telemetry outage must not block a release build; the missing maps are announced.
          errorHandler: (error) =>
            console.warn('[observability] Source map upload failed; the build continues.', error.message),
        })
      : []),
  ],
  resolve: {
    // Read path aliases from tsconfig.json (TypeScript 6.0+ recommended)
    tsconfigPaths: true,
    // Explicit alias as fallback for Vite 8 / Rolldown resolution
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080/ctt-server',
        changeOrigin: true,
      },
    },
  },
  build: {
    // Hidden maps exist only to be uploaded, and only the CI run above constructs the plugin.
    sourcemap: uploadSourceMaps ? 'hidden' : false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Only ECharts is grouped by hand: it is large, used by one lazy feature, and would
          // otherwise land in a chunk shared with the entry. Do not group the rest of the
          // dependencies or the features — groups that match shared source modules absorb them
          // into whichever feature chunk was seen first, and the entry then preloads that whole
          // feature. That is what pushed the initial payload to 508 kB before P7.4.
          groups: [
            {
              test: /node_modules\/(echarts|zrender)/,
              name: 'vendor-echarts',
            },
          ],
        },
      },
    },
  },
})
