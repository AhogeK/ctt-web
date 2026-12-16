# leaderboard — principles

## P1. The server owns legality and meaning; the page owns a deliberate UI policy

The backend's `LeaderboardDimension.supports(period)` is the authority on legal pairs. Illegal
pairs are HTTP 400 `COMMON_003`; the frontend mirrors the legal matrix in `DIMENSION_PERIODS` and
must never construct a request outside it.

The page then offers a **subset by product decision** (`UI_DIMENSIONS`, `UI_PERIODS`,
`UI_DEFAULT_PERIODS` in `useLeaderboard.ts`):

- **`GROWTH` is not offered.** Its score is an absolute period-over-period delta, so it ranks
  prior volume rather than improvement and needs a sentence of explanation. The endpoint keeps
  serving it for API consumers; the page does not present it.
- **`WEEK` is withheld for `STREAK` and `ACTIVE_DAYS`.** A weekly streak/active-days board caps
  every engaged user at 7 and becomes a tie list. The server still accepts the pair.
- **`ACTIVE_DAYS` defaults to `MONTH`** (lifetime count mostly tracks account age) while `ALL`
  stays first in the chip order; the subtitle states the default (`activeDaysScope`).
- Every other offered dimension defaults to `ALL` and lists `ALL` first.

Do not "fix" a missing chip or expose `GROWTH` without a product decision: this is policy, not a
bug. UI policy must always stay a subset of the server's legal set; a subset violation would turn
into a 400 the reader cannot act on.

## P2. One response is the whole page

`GET /api/v1/leaderboard` returns `entries`, `currentUserRank` and `totalParticipants` together.
There is no second `/me` request. `currentUserRank` and `displayName` arrive as **absent JSON keys**
(Jackson `non_null`), not nulls; the schema must accept absence and default to `null`.

`totalParticipants` is the whole board size and is always present. It makes "is there another
page" exact (`offset + entries.length < totalParticipants`); never infer the end from a full page.
`rank` is the server's 1-based competition rank with ties shared; never derive position from the
row index.

## P3. Identity is `userId`, never rank or name

Display names are not unique and can be absent for a deleted account. Rows are keyed, highlighted
and matched to the caller by `userId`. The caller's id comes from `useAuthStore().userId`; the own
row marker (`aria-current="true"`) follows that id so tied rows are not both marked. The jump
control moves directly to `floor((rank - 1) / 20) * 20`, then scrolls/emphasises the row; it never
walks intervening pages.

## P4. Units are a dimension decision, exhaustively checked

One `score` number means seconds, days or a signed delta depending on dimension. `formatScore` must
stay an exhaustive `switch` with **no `default`**: a new dimension has to fail compilation until
its unit is chosen. `TOTAL`/`NIGHT_OWL`/`EARLY_BIRD`/`LANGUAGE` are merged seconds; `STREAK` and
`ACTIVE_DAYS` are day counts (never `formatDuration` — `2` would print as `2h`); `GROWTH` is signed
seconds (`+`/`−`, U+2212 for minus, zero unsigned). Locale wording differs: Chinese uses word
units (`formatZhDuration`), English uses compact duration. `show` values are raw server scores;
only display formatting is local.

## P5. Absence is not an error; empty and shrink are real states

Because activity dimensions rank only positive scores, a user with no activity is absent from the
board and `currentUserRank` is absent/null. The page states "Not ranked" beside the board size
(or omits the jump) rather than rendering an error. `GROWTH` keeps zero and negative scores as
measurements.

An empty first page is a legitimate 200 state ("No one is ranked yet"). A page past the end is a
different state ("Nothing more to show") and must carry its own way back, because a board can
shrink — deleting sessions removes members and lowers `totalParticipants` between requests. Error
states are reserved for failed requests and offer retry.

## P6. Switching boards never blanks the visible list

Query keys include `(dimension, period, language, offset)`; an unvisited key has no cache, so
without `placeholderData: keepPreviousData` the list is replaced by skeletons for a frame and back.
Keep previous rows during the transition, dim them and set `aria-busy="true"` while
`isPlaceholderData` (the rows belong to the previous board — keeping them unmarked would be worse),
disable the jump control, and show skeletons only for the initial `isPending`. Removing either
the placeholder data or the busy/dim marker is a regression, not polish.

## P7. Language is a partitioned board with a guarded entry

`LANGUAGE` is the only dimension requiring `language`; every other dimension rejects a language
and `LANGUAGE` without one rejects both ways with `COMMON_003`. Model the request as a
discriminated union and send `language` only on the `LANGUAGE` branch. The tab is offered only when
the catalogue is non-empty (every language selection would otherwise be a 400); a failed catalogue
leaves the rest of the page usable. Selecting the dimension auto-selects the first board in the
**grouped display order**, not raw catalogue order, and keeps the chosen board when leaving and
returning. Group by Linguist category (`PROGRAMMING`, `MARKUP`, `DATA`, `PROSE`, `OTHER`), drop
empty categories, and put `hasMembers` boards first with a divider when the response contains both.

## P8. Route and shell are part of the page

`/leaderboard` must be a parent record under `AppLayout` with a `path: ''` child and a redirect to
the named child; navigating by the parent name otherwise resolves the parent alone and renders a
blank content region. The sidebar entry and `requiresAuth` live with the route metadata. The
language switch and route title follow the app's standard `meta.titleKey` mechanism.

## P9. Accessibility is explicit, not implied

Dimension/period pickers are labelled button groups (`role="group"` + `aria-pressed`), not a
`tablist` — there is no tabpanel and no arrow-key model to owe the reader. The medal/numeral is
`aria-hidden`; the row badge states `#rank` with the real rank. The list is `<ol role="list">`
(Tailwind preflight removes list semantics in Safari/VoiceOver). The jump pulse is animation-only
and is dropped under `html[data-motion='reduce']`; the scroll still happens.
