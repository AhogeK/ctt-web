# Contributing to ctt-web

Thanks for contributing! This guide covers everything you need to know.

## Getting Started

```bash
# Clone and install
git clone https://github.com/AhogeK/ctt-web
cd ctt-web
pnpm install

# Start development server
pnpm dev
```

**Prerequisites:**

- Node.js `^20.19.0 || >=22.12.0`
- pnpm `12.29.0` (pinned in `packageManager`) — enable it with `corepack enable`

## Code Style

**Linting:** Oxlint via Vite Plus (`vp lint`)

```bash
pnpm lint           # Check and fix
pnpm exec vp lint . # Read-only check, as CI runs it
```

**Formatting:** Oxfmt via Vite Plus (`vp fmt`), scoped to `src/`

```bash
pnpm format       # Format src/ files
pnpm format:check # Check src/ without writing
```

**TypeScript:** Strict mode, no `any`

```bash
pnpm type-check  # Verify types
```

**Vue Conventions:**

- Always use `<script setup lang="ts">`
- Props typed with `defineProps<{...}>()`
- Emits typed with `defineEmits<{...}>()`
- Use `defineModel` for two-way binding
- No Options API in new code

**Naming:**

- Components: `PascalCase.vue`
- Composables: `use*.ts` (camelCase)
- Stores: `use*Store.ts` (camelCase)
- Constants: `UPPER_SNAKE_CASE`
- Files/dirs: `kebab-case`

## Commit Messages

Follow Conventional Commits with optional scope:

```
feat(dashboard): implement coding heatmap chart
fix(auth): handle JWT expiry redirect loop
docs: update README installation steps
refactor: extract auth logic to composable
test: add auth store unit tests
chore: update pnpm-lock.yaml
```

**Format:** `<type>(<scope>): <subject>` (lowercase, no period)

**Types:**

- `feat` — New feature
- `fix` — Bug fix
- `docs` — Documentation only
- `style` — Formatting (no logic change)
- `refactor` — Code refactor
- `perf` — Performance improvement
- `test` — Test additions/changes
- `chore` — Maintenance, config, deps
- `ci` — CI/CD changes

**Setup commit template:**

```bash
git config commit.template .gitmessage
```

## Pull Requests

See [docs/dev-handbook.md §4.6](docs/dev-handbook.md#46-pull-request-hygiene) for the full PR
hygiene contract and [§4.9](docs/dev-handbook.md#49-worker-identity-and-role-boundaries) for
worker identity and role boundaries.

**Two PR lanes:**

- **Develop PRs (incremental):** branch from `develop`, use the local gates below, and target
  `develop`. The full CI suite and the PR-hygiene workflow do not run on develop PRs; reviewers can
  run `node scripts/check-pr-hygiene.mjs --pr <number>` when needed.
- **Master stage-delivery PRs:** title the PR after the stage deliverable in descriptive English.
  Never use a `type(scope):` prefix and never call it "sync". The full CI suite and the
  master-only `.github/workflows/pr-hygiene.yml` workflow run on these PRs and must pass before
  merge.

**Every non-Renovate PR body has four required sections:** `Summary`, `Verification`,
`Residual risk`, and `Checklist`. Every checklist line must be checked (`- [x]`) or
rewritten/removed when it does not apply; no unchecked `- [ ]` line may remain at merge.

**Roles and ownership:**

- Every non-draft PR has one owner (GitHub assignee).
- Record fixed implementer and reviewer agents (role names) in the body or in a comment, using:
  `**Fixed roles (process record):** implementer: <name> · reviewer: <name>`.
- The reviewer must not be the implementer. Rework always returns to the same implementer and
  re-review to the same reviewer until merge; never rotate reviewers mid-PR.
- Renovate PRs (head branch starting with `renovate/`) are the exception: their title and
  assignee (`AhogeK`) rules still apply, but the body structure, checklist and fixed-roles checks
  are skipped and the owner lane records the fixed roles in a comment.

**No docs-only or memory-only follow-up PRs:** bundle documentation and memory updates into the
change PR, or into the milestone master stage-delivery PR.

**Branch naming:** `<type>/<kebab-purpose>` — for example `feat/dashboard-charts`,
`fix/auth-redirect`, `docs/contributing-guide`, or `refactor/extract-composable`. Do not put issue
or PR numbers in the branch name; put those links in the PR body and Project.

**Local gates before submitting a develop PR:**

- [ ] `pnpm lint` passes
- [ ] `pnpm type-check` passes
- [ ] `pnpm build-only` passes
- [ ] Tests added/updated for new features
- [ ] The end-to-end spec for the flow you touched passes:
      `pnpm test:e2e --project=chromium e2e/<area>/<spec>.spec.ts`
- [ ] No `any` types introduced
- [ ] No API data stored in Pinia
- [ ] Error states handled in all queries
- [ ] i18n keys used (no hardcoded strings)
- [ ] No `console.log` left in code

**PR process:**

1. Create a `<type>/<kebab-purpose>` branch from `develop`.
2. Make changes and commit following Conventional Commits.
3. Push and open a PR to `develop` with the four required sections, one assignee, and the fixed
   roles record.
4. Pass the local gates and independent review, then merge to `develop`.
5. At stage close, open one master stage-delivery PR with the stage's non-AI content, titled with
   the deliverable (never "sync"); full CI and PR hygiene must be green before merge.

## Testing

**Run tests:**

```bash
pnpm test:unit     # Unit tests (Vitest)
pnpm test:coverage # Unit tests + coverage/lcov.info (what master CI sends to SonarCloud)
pnpm test:e2e      # E2E tests (Playwright)
```

**First-time E2E setup:**

```bash
pnpm exec playwright install
```

**Coverage expectations:**

- Unit tests (composables, utils): > 80%
- Component tests: critical interaction paths
- E2E tests: login → dashboard → device management
- Master CI runs `pnpm test:coverage` once: the same Vitest run produces the test verdict and the LCOV report read by SonarCloud. New code must clear the Sonar quality gate; test files are classified as test code, not uncovered source.

**Test structure (AAA pattern):**

```typescript
describe('UserCard', () => {
  it('should display username', () => {
    // Arrange
    const user = { username: 'AhogeK' }
    // Act
    render(UserCard, { props: { user } })
    // Assert
    expect(screen.getByText('AhogeK')).toBeInTheDocument()
  })
})
```

## Project Structure

```
src/
├── features/       # Feature modules (auth, dashboard, devices, leaderboard)
├── layouts/        # Layout components
├── components/     # Shared components
│   ├── ui/         # shadcn-vue base components
│   └── charts/     # ECharts wrappers
├── composables/    # use*.ts shared logic
├── lib/
│   ├── api/        # ofetch instance + typed API calls
│   └── schemas/    # Zod schemas (aligned with backend DTOs)
├── stores/         # Pinia stores (auth session, theme, motion preference)
├── router/         # Vue Router + guards
├── i18n/           # zh-CN / en-US locale files
└── views/          # Top-level views
```

**State management:**

| State Type   | Tool               | Scope                   |
| ------------ | ------------------ | ----------------------- |
| Server State | TanStack Query     | All API data            |
| URL State    | vue-router query   | Filters, pagination     |
| Global UI    | Pinia              | Auth session, theme     |
| Local UI     | `ref` / `reactive` | Component-level toggles |

**Anti-patterns (forbidden):**

- Storing API response data in Pinia
- Prop drilling beyond 2 levels
- Using `v-html` without sanitization

## Resources

- [Vue 3 Docs](https://vuejs.org/)
- [Vite 8 Docs](https://vitejs.dev/)
- [shadcn-vue](https://www.shadcn-vue.com/)
- [Pinia](https://pinia.vuejs.org/)
- [TanStack Query](https://tanstack.com/query)
- [Zod](https://zod.dev/)
