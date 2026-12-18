# Support search endpoint and Help updates

Date: 2026-12-19. Repo: medius-docs. Pairs with clanker-bot's support assistant.

## Intent

Give the Discord bot a support-only search endpoint over the site's existing live index,
and fill the Help gaps that tickets showed. Search queries and Help text stay the source of
truth in the same build.

## Endpoint

- `POST /api/support/search` with JSON `{query, limit}` (body max 2 KB, query max 500
  characters, limit 1 to 10, default 3).
- Uses `liveSearcher` (built index plus live releases and device reports with `SYNONYMS`)
  with a finished query, filters out external sites, dedupes by path.
- A Help anchor (`/guide/help#...`) returns its entry text's first line (the answer) as
  `kind: "help"`; other entries return `snippet(entry, terms)`. Every result has an
  absolute `url`. Response includes `helpUrl` for the Help page fallback.
- `cache-control: no-store`, 405 for other methods, 400 for bad JSON, 413 for oversized
  bodies, 503 when the index is not built.

## Help and search

New Help items: `how-install` (Install), `software-support` (Software), `ban-risk` and
`serial-number` (Medius). `mouse-and-keyboard` now names the USB hub limit. Keywords in
`src/app/search/extra.ts` cover the new anchors and ticket wording. The privacy page notes
the bot's search request is not stored and that ticket check totals have no member ID.

## Verification

Unit tests for `supportSearch` and `handleSupportSearch`; `bun run test`;
`bun run build:full` (search index checks keyword paths).
