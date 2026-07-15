---
name: Wager race CSV sync
description: How the rekztv leaderboard auto-syncs from a published Google Sheets CSV instead of scraping Stake.com.
---

The leaderboard (artifacts/api-server/src/routes/leaderboard.ts) polls a published Google Sheets CSV
(export URL ending in `/pub?output=csv`) every 30 min instead of scraping Stake.com via Jina Reader.

CSV columns: affiliate_name, campaign_code, user_name, wagered, rank, start_date_utc, end_date_utc.
Rows are filtered to this streamer's affiliate by matching campaign_code (or affiliate_name) against
the CAMPAIGN_CODE constant ("leon"); if nothing matches, all rows are used as a defensive fallback
(covers the case where the sheet owner scopes it to one affiliate only).

The CSV has no prize column. Prize per rank is a hardcoded PRIZE_BY_RANK map in leaderboard.ts
(1st $1000, 2nd $500, 3rd $200, 4th $150, 5th $100, 6th $50, rest $0 — $2,000 total pool), confirmed
with the user as "same as current" when the CSV-based sync replaced the old Stake-scraping flow.

**Why:** the affiliate/tracker provides wager data as a shared published sheet across streamers, not
a scrapable Stake leaderboard page — CSV parsing is far more reliable than regex-scraping rendered HTML.

**How to apply:** if the sheet's columns or the affiliate's campaign code change, update the CAMPAIGN_CODE
constant and column lookups in parseWagerRaceCsv. If sync fails with "No wager race entries found in CSV",
it means the published sheet currently has no data rows (header only) — this is expected until the sheet
owner populates it, and the previous leaderboard data is left untouched (no destructive overwrite on failure).
