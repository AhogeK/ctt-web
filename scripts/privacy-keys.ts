/**
 * Shared storage-key extraction for the privacy-notice checks.
 *
 * Two runtimes enforce the same invariant: the unit test reads sources through Vite
 * (`import.meta.glob`) and `scripts/check-privacy-parity.mjs` walks `src/` with Node's filesystem.
 * Both hand raw file text to `storageKeysWritten`, so a heuristic fix lands in one place instead of
 * drifting between two implementations.
 *
 * Extraction is an AST pass, not a regex over text. TypeScript is already a devDependency (through
 * `vue-tsc`), and parsing lets the scan see what quoting cannot hide:
 *  - `localStorage.setItem(...)` / `sessionStorage.setItem(...)` arguments, including
 *    `globalThis?.localStorage.…` and the `getItem`/`removeItem` variants;
 *  - a key passed through a same-file `const` (`const KEY = '…'`, or a member of a same-file object
 *    such as `STORAGE_KEYS.ACCESS_TOKEN`);
 *  - string literals and no-substitution template literals (`\`ctt.motion\``);
 *  - Vue SFCs, whose `<script setup lang="ts">` block is extracted and parsed as TypeScript.
 *
 * What remains invisible, by design: a key computed at runtime (`'ctt.' + suffix`, a server-supplied
 * name, a member imported from another module whose object this scan cannot see). Those are not
 * enumerable from source, so the privacy notice cannot list them either; the notice's own copy is
 * the place to describe them. The `NO_SUBSTITUTION` assumption is deliberate: a template with
 * `${…}` is computed, and guessing its shape would make this check report fiction.
 */
import ts from 'typescript'

export interface SourceFile {
  /** Repository-relative path, `/`-separated (`src/stores/auth.ts`). */
  path: string
  text: string
}

/**
 * `ctt`-prefixed literals that are not storage.
 *
 * The scan errs on the side of reporting too much: a missing key makes the notice wrong, a spurious
 * one is a one-line fix here. The cross-tab refresh lock is the only name in this shape today.
 */
const NOT_STORAGE: Record<string, true> = { 'ctt-refresh': true }

/**
 * Cookies the server sets, so no frontend file writes them.
 *
 * This is a fixed list, not a `kind: 'cookie'` label: a browser-storage row mislabelled as a cookie
 * would otherwise excuse itself from the "must have a writer" check. `ctt_access_token` is both a
 * server cookie and a `localStorage` entry; it is written by the store, but exempting the name is
 * harmless because the forward check still requires it to be listed.
 */
export const SERVER_SET_COOKIES: Record<string, true> = {
  'XSRF-TOKEN': true,
  ctt_refresh_token: true,
  ctt_access_token: true,
  ctt_oauth_state: true,
}

/** A file is storage-relevant only if it mentions one of these; other files are full of literals. */
const STORAGE_USE = /localStorage|sessionStorage|useStorage|useLocalStorage|useSessionStorage|document\.cookie/

/** Objects whose property access is a storage operation. */
const STORAGE_HOSTS: Record<string, true> = { localStorage: true, sessionStorage: true }

/** Property names on those objects that take the key as their first argument. */
const STORAGE_METHODS: Record<string, true> = { getItem: true, setItem: true, removeItem: true }

/** VueUse composables that take the key as their first argument. */
const STORAGE_COMPOSABLES: Record<string, true> = {
  useStorage: true,
  useLocalStorage: true,
  useSessionStorage: true,
}

/** A declared name that is a key even when the declaration is in a file that never stores anything. */
const KEY_CONSTANT_NAME = /(?:_KEY|_COOKIE_NAME)$/

/**
 * This project's storage keys carry the `ctt` prefix, joined by a dot, dash or underscore — the
 * hyphen last, or the character class turns into a range that excludes it. Cookie names and the two
 * names vueuse manages are the known exceptions.
 */
const KEY_SHAPE = /^(?:ctt[._-]|vueuse-color-scheme$|theme-appearance$|XSRF-TOKEN$)/

/** `<script setup lang="ts">…</script>` in a single-file component. */
const SFC_SCRIPT = /<script\b[^>]*>([\s\S]*?)<\/script>/gi

/** Files whose literals are not evidence of what the browser stores. */
function excluded(path: string): boolean {
  const normalized = `/${path.replaceAll('\\', '/').replace(/^\/+/, '')}`
  return (
    normalized.includes('/__tests__/') ||
    normalized.includes('/i18n/locales/') ||
    normalized.includes('/legal/content/')
  )
}

/** The text of a string literal or a template with no substitutions; `undefined` for anything else. */
function literalValue(node: ts.Node | undefined): string | undefined {
  if (!node) return undefined
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    return literalValue(node.expression)
  }
  return undefined
}

/** Resolve a call argument to a key through a literal or a same-file declaration. */
function resolveKey(
  node: ts.Expression | undefined,
  literals: ReadonlyMap<string, string>,
  members: ReadonlyMap<string, ReadonlyMap<string, string>>,
): string | undefined {
  const direct = literalValue(node)
  if (direct !== undefined) return direct
  if (!node) return undefined
  if (ts.isIdentifier(node)) return literals.get(node.text)
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.expression)) {
    return members.get(node.expression.text)?.get(node.name.text)
  }
  return undefined
}

/** The key argument of a storage call, or `undefined` when the call is not one. */
function callKey(
  call: ts.CallExpression,
  literals: ReadonlyMap<string, string>,
  members: ReadonlyMap<string, ReadonlyMap<string, string>>,
): string | undefined {
  const callee = call.expression

  if (ts.isIdentifier(callee)) {
    if (!STORAGE_COMPOSABLES[callee.text]) return undefined
    return resolveKey(call.arguments[0], literals, members)
  }
  if (!ts.isPropertyAccessExpression(callee)) return undefined

  const method = callee.name.text
  if (!STORAGE_METHODS[method]) return undefined
  // `localStorage.setItem` and `globalThis?.localStorage.setItem`: the host is the direct identifier,
  // or the last property in the chain that ends on it.
  const target = callee.expression
  const host = ts.isIdentifier(target)
    ? target.text
    : ts.isPropertyAccessExpression(target)
      ? target.name.text
      : undefined
  if (!host || !STORAGE_HOSTS[host]) return undefined
  return resolveKey(call.arguments[0], literals, members)
}

/** Parse every script block of a file: the TS module itself, or the SFC's script section. */
function scriptSources(path: string, text: string): string[] {
  if (!path.endsWith('.vue')) return [text]
  return [...text.matchAll(SFC_SCRIPT)].map((match) => match[1]!)
}

/** Add every key one file can write to `keys`. */
function scanFile(path: string, text: string, keys: Set<string>): void {
  const storageAware = STORAGE_USE.test(text)

  for (const source of scriptSources(path, text)) {
    const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TS)
    const literals = new Map<string, string>()
    const members = new Map<string, Map<string, string>>()

    const collectDeclarations = (node: ts.Node): void => {
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
        const name = node.name.text
        const value = literalValue(node.initializer)
        if (value !== undefined) {
          if (!literals.has(name)) literals.set(name, value)
          if (KEY_CONSTANT_NAME.test(name)) keys.add(value)
        }
        const initializer = node.initializer
        if (initializer && ts.isObjectLiteralExpression(initializer)) {
          const properties = new Map<string, string>()
          for (const property of initializer.properties) {
            if (!ts.isPropertyAssignment(property)) continue
            const propertyName =
              ts.isIdentifier(property.name) || ts.isStringLiteral(property.name) ? property.name.text : undefined
            const propertyValue = literalValue(property.initializer)
            if (propertyName !== undefined && propertyValue !== undefined) properties.set(propertyName, propertyValue)
          }
          if (!members.has(name)) members.set(name, properties)
        }
      }
      ts.forEachChild(node, collectDeclarations)
    }
    collectDeclarations(file)

    const collectUses = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        const key = callKey(node, literals, members)
        if (key !== undefined) keys.add(key)
      }
      // A storage-aware file may hand the key to a helper or an imported composable this scan
      // cannot follow; the literal still names the key, so it counts.
      if (storageAware) {
        const value = literalValue(node)
        if (value !== undefined && KEY_SHAPE.test(value)) keys.add(value)
      }
      ts.forEachChild(node, collectUses)
    }
    collectUses(file)
  }
}

/**
 * The set of keys application code can write.
 *
 * `files` is every `src` module the build compiles (tests and the notice's own copy excluded here),
 * in any order.
 */
export function storageKeysWritten(files: readonly SourceFile[]): Set<string> {
  const keys = new Set<string>()
  for (const { path, text } of files) {
    if (excluded(path)) continue
    scanFile(path, text, keys)
  }
  return new Set([...keys].filter((key) => !NOT_STORAGE[key]))
}

/** One notice row may name several keys: `ctt_user_id, ctt_session`. */
export function splitListedName(name: string): string[] {
  return name
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

/**
 * Keys the notice lists that no frontend file writes and that are not server-set cookies.
 *
 * The row's `kind` is not consulted: a browser-storage row mislabelled `cookie` must still prove a
 * writer, which is why the exemption is the name list above.
 */
export function unbackedStorageKeys(items: readonly { name: string }[], written: ReadonlySet<string>): string[] {
  return [...new Set(items.flatMap((item) => splitListedName(item.name)))].filter(
    (key) => !SERVER_SET_COOKIES[key] && !written.has(key),
  )
}
