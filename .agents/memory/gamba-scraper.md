---
name: Gamba leaderboard auto-scraper
description: How the server automatically scrapes gamba.com/promotions/exclusive-leaderboards/14917 every 30 minutes without an API key.
---

## The rule
Use `https://r.jina.ai/<URL>` (Jina Reader) to render JavaScript-heavy pages from server-side Node.js fetch — zero API key, zero auth, completely free.

**Why:** Firecrawl's `externalApi__firecrawl` callback only works in the code_execution sandbox, not in server Node.js. Jina Reader at `r.jina.ai` renders JS, returns clean markdown, and is callable via plain `fetch`.

**How to apply:** Set headers `Accept: text/plain`, `X-Wait-For-Selector: tbody`, `X-Timeout: 20` on the Jina fetch. Parse the returned markdown with the regex patterns in `artifacts/api-server/src/routes/leaderboard.ts` (`parseGambaMarkdown`).

## Gamba markdown structure (tested 2026-07-05)
- Date range: `MM/DD/YY-MM/DD/YY` in the page text
- Podium (1-3): `Xst/nd/rd Place\n\n![avatar](URL)\n\n[![rank icon](*/icon20)]?USERNAME\n\nWagered: $N,NNN\n\n![gem](URL)$PRIZE`
  - Hidden players have no rank icon — username appears on its own line
  - Rank icon URL ends in `/icon20)`, username follows immediately after closing `)`
- Table rows (4+): `\n\nRANK\n\n![avatar](URL)\n\n![rank icon](*/icon20)USERNAME\n\n$WAGERED\n\n![gem](URL)$PRIZE`

## Polling
- `setTimeout(runAutoSync, 5000)` on server startup (DB settle time)
- `setInterval(runAutoSync, 30 * 60 * 1000)` every 30 minutes
- Both in `artifacts/api-server/src/routes/leaderboard.ts` (module-level side effect)
- `GET /api/leaderboard/last-sync` returns last sync timestamp
- `POST /api/leaderboard/trigger-sync` (key: SYNC_KEY env var) for manual trigger
