/**
 * The release string every event carries.
 *
 * Two builds of the same version must still be distinguishable: a bug fixed in `0.78.3` is not the
 * one still happening in the earlier `0.78.3`. The commit is injected by the Vite config at build
 * time because the browser has no access to Git and no other field in a static bundle names the
 * checkout that produced it. When Git is unavailable, the version alone is still a usable answer.
 *
 * @returns `<package version>+<short commit>`, or just the version
 */
export function buildRelease(): string {
  const version = import.meta.env.VITE_APP_VERSION || '0.0.0'
  const commit = (import.meta.env.VITE_COMMIT_SHA ?? '').trim()
  return commit ? `${version}+${commit}` : version
}
