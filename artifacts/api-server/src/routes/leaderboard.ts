import { Router } from "express";
import { db, leaderboardTable, previousLeaderboardTable } from "@workspace/db";
import { settingsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { logger } from "../lib/logger.js";
import {
  ListLeaderboardResponse,
  CreateLeaderboardEntryBody,
  GetLeaderboardStatsResponse,
  ListPreviousLeaderboardResponse,
  UpdateLeaderboardEntryParams,
  UpdateLeaderboardEntryBody,
  DeleteLeaderboardEntryParams,
} from "@workspace/api-zod";

// Published Google Sheets CSV containing wager race data. Columns:
// affiliate_name, campaign_code, user_name, wagered, rank, start_date_utc, end_date_utc
// Can be overridden via the trigger-sync endpoint (persists to the
// "leaderboard_scrape_url" setting).
const DEFAULT_SCRAPE_URL: string | null =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vT_42zmKiFWvXIDg__nCNolK-Q3RwLll0QfY9gS333UILlV1D9JDOKllZoZ4jrjjboomhA25d8pTHpY/pub?output=csv";
// The affiliate/campaign code identifying this streamer's rows in a shared sheet.
const CAMPAIGN_CODE = "leon";
// Prize pool distribution by rank — same as the leaderboard's current $2,000 pool.
const PRIZE_BY_RANK: Record<number, number> = { 1: 1000, 2: 500, 3: 200, 4: 150, 5: 100, 6: 50 };
function prizeForRank(rank: number): number {
  return PRIZE_BY_RANK[rank] ?? 0;
}
const POLL_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes
const EXPIRY_CHECK_INTERVAL_MS = 60 * 1000; // 1 minute

// ── Settings helpers ────────────────────────────────────────────────────────

async function getSetting(key: string): Promise<string | null> {
  const row = await db.select().from(settingsTable).where(eq(settingsTable.key, key));
  return row[0]?.value ?? null;
}

async function setSetting(key: string, value: string): Promise<void> {
  await db
    .insert(settingsTable)
    .values({ key, value })
    .onConflictDoUpdate({ target: settingsTable.key, set: { value } });
}

async function isLeaderboardActive(): Promise<boolean> {
  const value = await getSetting("leaderboard_active");
  return value !== "false";
}

// ── Expiry / archival ────────────────────────────────────────────────────────

/**
 * If the leaderboard is active but its end date has passed, archive the current
 * entries into "previous results" and mark the leaderboard as inactive until a
 * new leaderboard link is provided.
 * Returns true if the leaderboard is (now) inactive/expired.
 */
async function checkExpiryAndArchive(): Promise<boolean> {
  const active = await isLeaderboardActive();
  if (!active) return true;

  const endDateValue = await getSetting("leaderboard_date_end");
  if (!endDateValue) return false;

  const endDate = new Date(endDateValue);
  if (isNaN(endDate.getTime()) || endDate.getTime() > Date.now()) return false;

  const entries = await db.select().from(leaderboardTable).orderBy(leaderboardTable.rank);

  if (entries.length > 0) {
    const startDateValue = await getSetting("leaderboard_date_start");
    const archivedAt = new Date();

    await db.insert(previousLeaderboardTable).values(
      entries.map((e) => ({
        rank: e.rank,
        username: e.username,
        wagered: e.wagered,
        prize: e.prize,
        month: e.month,
        avatarUrl: e.avatarUrl,
        dateStart: startDateValue ? new Date(startDateValue) : null,
        dateEnd: endDate,
        archivedAt,
      }))
    );
  }

  await db.delete(leaderboardTable);
  await setSetting("leaderboard_active", "false");

  logger.info({ archivedCount: entries.length }, "Leaderboard expired — archived to previous results, now inactive");
  return true;
}

// ── Wager race CSV sync ────────────────────────────────────────────────────────

interface ScrapedEntry {
  rank: number;
  username: string;
  wagered: number;
  prize: number;
  month: string;
  avatarUrl: string | null;
}

interface ScrapeResult {
  entries: ScrapedEntry[];
  startDate: string | null;
  endDate: string | null;
  month: string;
}

/** Minimal RFC4180-ish CSV line parser (handles quoted fields with commas). */
function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function parseWagerRaceCsv(csv: string): ScrapeResult {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 1) throw new Error("CSV is empty");

  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const iAffiliate = idx("affiliate_name");
  const iCode = idx("campaign_code");
  const iUser = idx("user_name");
  const iWagered = idx("wagered");
  const iRank = idx("rank");
  const iStart = idx("start_date_utc");
  const iEnd = idx("end_date_utc");

  const rows = lines.slice(1).map((l) => parseCsvLine(l));

  const matchesCampaign = (row: string[]) => {
    const code = iCode >= 0 ? row[iCode]?.trim().toLowerCase() : "";
    const affiliate = iAffiliate >= 0 ? row[iAffiliate]?.trim().toLowerCase() : "";
    return code === CAMPAIGN_CODE || affiliate === CAMPAIGN_CODE;
  };

  let filtered = rows.filter(matchesCampaign);
  // Defensive fallback: if nothing matches the campaign code (e.g. sheet is
  // already scoped to this affiliate only), fall back to using every row.
  if (filtered.length === 0) filtered = rows;

  let startDate: string | null = iStart >= 0 ? filtered[0]?.[iStart]?.trim() || null : null;
  let endDate: string | null = iEnd >= 0 ? filtered[0]?.[iEnd]?.trim() || null : null;
  if (startDate && isNaN(new Date(startDate).getTime())) startDate = null;
  if (endDate && isNaN(new Date(endDate).getTime())) endDate = null;

  const month = endDate
    ? new Date(endDate).toLocaleString("en-US", { month: "long", year: "numeric" })
    : new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

  let entries: ScrapedEntry[] = filtered
    .map((row) => {
      const username = (iUser >= 0 ? row[iUser]?.trim() : "") || "Hidden";
      const wagered = parseFloat((iWagered >= 0 ? row[iWagered] : "0").replace(/[^0-9.\-]/g, "")) || 0;
      const rankRaw = iRank >= 0 ? parseInt(row[iRank]?.replace(/[^0-9]/g, "") || "", 10) : NaN;
      return { username, wagered, rank: rankRaw, month, avatarUrl: null as string | null };
    })
    .filter((e) => e.username);

  // If ranks are missing/invalid in the sheet, derive them from wagered amount.
  const hasValidRanks = entries.every((e) => !isNaN(e.rank) && e.rank > 0);
  if (!hasValidRanks) {
    entries = [...entries].sort((a, b) => b.wagered - a.wagered).map((e, i) => ({ ...e, rank: i + 1 }));
  } else {
    entries = [...entries].sort((a, b) => a.rank - b.rank);
  }

  const result: ScrapedEntry[] = entries.map((e) => ({
    rank: e.rank,
    username: e.username,
    wagered: e.wagered,
    prize: prizeForRank(e.rank),
    month: e.month,
    avatarUrl: e.avatarUrl,
  }));

  return { entries: result, startDate, endDate, month };
}

async function scrapeStake(url?: string): Promise<ScrapeResult> {
  const targetUrl = url ?? (await getSetting("leaderboard_scrape_url")) ?? DEFAULT_SCRAPE_URL;
  if (!targetUrl) throw new Error("No leaderboard scrape URL configured yet");
  const res = await fetch(targetUrl, { headers: { Accept: "text/csv" } });
  if (!res.ok) throw new Error(`CSV fetch HTTP ${res.status}`);
  const csv = await res.text();
  // Empty result (e.g. sheet has only a header row) is valid — it means
  // "no entries yet", not a scrape failure. syncFromScrape will clear the
  // leaderboard so the site shows an empty state instead of stale data.
  return parseWagerRaceCsv(csv);
}

async function syncFromScrape(result: ScrapeResult): Promise<number> {
  await db.delete(leaderboardTable);
  const inserted =
    result.entries.length > 0
      ? await db
          .insert(leaderboardTable)
          .values(
            result.entries.map((e) => ({
              rank: e.rank,
              username: e.username,
              wagered: String(e.wagered),
              prize: String(e.prize),
              month: e.month,
              avatarUrl: e.avatarUrl ?? null,
            }))
          )
          .returning()
      : [];

  if (result.startDate) {
    await setSetting("leaderboard_date_start", result.startDate);
  }
  if (result.endDate) {
    const parsedEnd = new Date(result.endDate);
    // Only persist the CSV end date if it's a valid date in the future.
    // A past end date from the sheet would immediately trigger expiry and
    // override any manually-set correct end date.
    if (!isNaN(parsedEnd.getTime()) && parsedEnd.getTime() > Date.now()) {
      await setSetting("leaderboard_date_end", result.endDate);
    }
  }

  await setSetting("leaderboard_last_sync", new Date().toISOString());
  // A fresh sync means a new leaderboard link/data was provided — reactivate.
  await setSetting("leaderboard_active", "true");

  return inserted.length;
}

async function runAutoSync(): Promise<void> {
  try {
    const expired = await checkExpiryAndArchive();
    if (expired) {
      logger.info("Leaderboard inactive — skipping auto-sync until a new leaderboard link is provided");
      return;
    }
    const scrapeUrl = (await getSetting("leaderboard_scrape_url")) ?? DEFAULT_SCRAPE_URL;
    if (!scrapeUrl) {
      logger.info("No Stake leaderboard scrape URL configured yet — skipping auto-sync");
      return;
    }
    const result = await scrapeStake(scrapeUrl);
    const count = await syncFromScrape(result);
    logger.info({ count, month: result.month }, "Auto-synced Stake leaderboard");
  } catch (err) {
    logger.error({ err }, "Auto-sync failed");
  }
}

// Run immediately on startup (after a short delay to let DB settle), then every 30 min
setTimeout(() => { void runAutoSync(); }, 5000);
setInterval(() => { void runAutoSync(); }, POLL_INTERVAL_MS);
// Check more frequently for expiry so the countdown transitions to "inactive" promptly
setInterval(() => { void checkExpiryAndArchive(); }, EXPIRY_CHECK_INTERVAL_MS);

// ── Router ────────────────────────────────────────────────────────────────────

const router = Router();

// ── GET /leaderboard ───────────────────────────────────────────────────────
router.get("/leaderboard", async (req, res) => {
  try {
    const entries = await db
      .select()
      .from(leaderboardTable)
      .orderBy(leaderboardTable.rank);

    const parsed = ListLeaderboardResponse.parse(
      entries.map((e) => ({
        id: e.id,
        rank: e.rank,
        username: e.username,
        wagered: Number(e.wagered),
        prize: Number(e.prize),
        month: e.month,
        avatarUrl: e.avatarUrl ?? null,
        createdAt: e.createdAt.toISOString(),
      }))
    );
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Failed to list leaderboard");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /leaderboard/previous ──────────────────────────────────────────────
router.get("/leaderboard/previous", async (req, res) => {
  try {
    const latest = await db
      .select({ archivedAt: previousLeaderboardTable.archivedAt })
      .from(previousLeaderboardTable)
      .orderBy(desc(previousLeaderboardTable.archivedAt))
      .limit(1);

    if (latest.length === 0) {
      res.status(404).json({ error: "Previous results not available" });
      return;
    }

    const batchTime = latest[0].archivedAt;
    const entries = await db
      .select()
      .from(previousLeaderboardTable)
      .where(eq(previousLeaderboardTable.archivedAt, batchTime))
      .orderBy(previousLeaderboardTable.rank);

    const first = entries[0];
    const parsed = ListPreviousLeaderboardResponse.parse({
      month: first?.month ?? "",
      dateStart: (first?.dateStart ?? batchTime).toISOString(),
      dateEnd: (first?.dateEnd ?? batchTime).toISOString(),
      entries: entries.map((e) => ({
        rank: e.rank,
        username: e.username,
        wagered: Number(e.wagered),
        prize: Number(e.prize),
        avatarUrl: e.avatarUrl ?? null,
      })),
    });
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Failed to get previous leaderboard");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── DELETE /leaderboard/previous ────────────────────────────────────────────
router.delete("/leaderboard/previous", async (req, res) => {
  try {
    const syncKey = process.env.SYNC_KEY || "invictus2026";
    const key = (req.body as { key?: string } | undefined)?.key ?? (req.query.key as string | undefined);
    if (key !== syncKey) {
      res.status(401).json({ error: "Invalid sync key" });
      return;
    }
    const deleted = await db.delete(previousLeaderboardTable).returning();
    req.log.info({ count: deleted.length }, "Previous leaderboard results cleared");
    res.json({ success: true, count: deleted.length });
  } catch (err) {
    req.log.error({ err }, "Failed to clear previous leaderboard");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /leaderboard/stats ─────────────────────────────────────────────────
router.get("/leaderboard/stats", async (req, res) => {
  try {
    const entries = await db.select().from(leaderboardTable).orderBy(leaderboardTable.rank);

    const totalPrizePool = entries.reduce((sum, e) => sum + Number(e.prize), 0);
    const totalEntries = entries.length;
    const topWagered = entries.length > 0 ? Number(entries[0].wagered) : 0;
    const month =
      entries.length > 0
        ? entries[0].month
        : new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

    const dateEndRow = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, "leaderboard_date_end"));
    const storedDateEnd = dateEndRow[0]?.value;
    const active = await isLeaderboardActive();

    const parsed = GetLeaderboardStatsResponse.parse({
      month,
      totalPrizePool,
      totalEntries,
      topWagered,
      active,
      ...(storedDateEnd ? { endDate: storedDateEnd } : {}),
    });
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Failed to get leaderboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /leaderboard/last-sync ─────────────────────────────────────────────
router.get("/leaderboard/last-sync", async (req, res) => {
  try {
    const row = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, "leaderboard_last_sync"));
    res.json({ lastSync: row[0]?.value ?? null });
  } catch (err) {
    req.log.error({ err }, "Failed to get last sync");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── POST /leaderboard/trigger-sync ────────────────────────────────────────
router.post("/leaderboard/trigger-sync", async (req, res) => {
  try {
    const syncKey = process.env.SYNC_KEY || "invictus2026";
    const body = req.body as {
      key?: string;
      url?: string;
      entries?: Array<{ rank: number; username: string; wagered: number; prize: number; avatarUrl?: string | null }>;
      month?: string;
      startDate?: string;
      endDate?: string;
    };
    if (body?.key !== syncKey) {
      res.status(401).json({ error: "Invalid sync key" });
      return;
    }

    let result: ScrapeResult;
    if (Array.isArray(body.entries)) {
      result = {
        entries: body.entries.map((e) => ({ ...e, avatarUrl: e.avatarUrl ?? null, month: body.month || "July 2026" })),
        month: body.month || "July 2026",
        startDate: body.startDate ?? null,
        endDate: body.endDate ?? null,
      };
    } else {
      if (body.url) await setSetting("leaderboard_scrape_url", body.url);
      result = await scrapeStake(body.url);
    }

    const count = await syncFromScrape(result);
    req.log.info({ count }, "Manual trigger-sync completed");
    res.json({ success: true, count, month: result.month, endDate: result.endDate });
  } catch (err) {
    req.log.error({ err }, "Trigger-sync failed");
    res.status(500).json({ error: String(err) });
  }
});

// ── GET /leaderboard/sync-bookmarklet.js ──────────────────────────────────
router.get("/leaderboard/sync-bookmarklet.js", (req, res) => {
  const syncKey = process.env.SYNC_KEY || "invictus2026";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const proto = req.headers["x-forwarded-proto"] || "https";
  const apiBase = `${proto}://${host}/api`;

  const script = `
(function(){
  'use strict';
  var API_BASE = '${apiBase}';
  var SYNC_KEY = '${syncKey}';

  function log(msg){ console.log('[INVICTUS Sync]', msg); }

  function extractFromVue(){
    try{
      var el = document.getElementById('__nuxt');
      if(!el || !el.__vue_app__) return null;
      function walk(node){
        if(!node) return null;
        var comp = node.component;
        if(comp && comp.provides){
          var keys = Object.getOwnPropertyNames(comp.provides).concat(Object.getOwnPropertySymbols(comp.provides));
          for(var i=0;i<keys.length;i++){
            var val = comp.provides[keys[i]];
            if(val && typeof val==='object'){
              var race = (val.currentRace && (val.currentRace.value || val.currentRace)) || null;
              if(race && race.leaderboard && race.leaderboard.length>0){
                log('Vue state found: '+JSON.stringify(race).slice(0,80));
                return race;
              }
            }
          }
          var r = walk(comp.subTree);
          if(r) return r;
        }
        if(Array.isArray(node.children)){
          for(var j=0;j<node.children.length;j++){
            var rr = walk(node.children[j]);
            if(rr) return rr;
          }
        }
        return null;
      }
      var inst = el.__vue_app__._instance;
      return walk(inst && inst.subTree);
    }catch(e){ log('Vue error: '+e.message); return null; }
  }

  function extractFromDOM(){
    log('Trying DOM parsing...');
    var entries = [];
    var rows = Array.from(document.querySelectorAll('tbody tr'));
    rows.forEach(function(row){
      var cells = Array.from(row.querySelectorAll('td')).map(function(td){ return td.innerText.trim(); });
      if(cells.length < 3) return;
      var rankText = cells[0].replace(/[^0-9]/g,'');
      if(!rankText) return;
      var rank = parseInt(rankText, 10);
      var username = cells[1].split('\\n').map(function(s){ return s.trim(); }).filter(Boolean)[0] || 'Hidden';
      var amounts = cells.slice(2).map(function(c){ return parseFloat(c.replace(/[^0-9.]/g,'')); }).filter(function(n){ return !isNaN(n) && n>0; });
      if(amounts.length >= 2) entries.push({rank:rank, username:username, wagered:amounts[0], prize:amounts[1]});
    });
    return entries.length>0 ? {leaderboard:entries, end_date:null} : null;
  }

  var race = extractFromVue() || extractFromDOM();
  if(!race || !race.leaderboard || !race.leaderboard.length){
    alert('\\u274C INVICTUS Sync: Could not find leaderboard data.\\nMake sure you are on the correct Stake INVICTUS leaderboard page and fully loaded.');
    return;
  }

  var endDate = race.end_date || race.endDate || null;
  var month = endDate
    ? new Date(endDate).toLocaleString('en-US',{month:'long',year:'numeric'})
    : new Date().toLocaleString('en-US',{month:'long',year:'numeric'});

  var entries = race.leaderboard.map(function(e){
    return {
      rank: e.rank || e.position || 0,
      username: e.username || (e.user && e.user.username) || e.name || 'Hidden',
      wagered: parseFloat(e.wagered || e.total_wagered || 0),
      prize: parseFloat(e.prize || e.prize_amount || 0),
      month: month,
    };
  });

  var preview = entries.slice(0,3).map(function(e){ return '#'+e.rank+' '+e.username; }).join(', ');
  if(!confirm('INVICTUS Sync\\nFound '+entries.length+' entries: '+preview+'\\n\\nSync to leaderboard now?')) return;

  fetch(API_BASE+'/leaderboard/sync', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({key:SYNC_KEY, entries:entries, dateEnd:endDate}),
  })
  .then(function(r){ return r.json(); })
  .then(function(d){
    if(d.success) alert('\\u2705 INVICTUS: Synced '+d.count+' entries!');
    else alert('\\u274C Sync failed: '+(d.error||'unknown error'));
  })
  .catch(function(e){ alert('\\u274C Network error: '+e.message); });
})();
`;

  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  res.send(script);
});

// ── POST /leaderboard/sync (manual bookmarklet endpoint) ───────────────────
interface SyncEntry {
  rank: number;
  username: string;
  wagered: number;
  prize: number;
  month: string;
}

interface SyncBody {
  key: string;
  entries: SyncEntry[];
  dateEnd?: string | null;
}

function parseSyncBody(raw: unknown): SyncBody {
  if (!raw || typeof raw !== "object") throw new Error("Invalid body");
  const b = raw as Record<string, unknown>;
  if (typeof b.key !== "string") throw new Error("key required");
  if (!Array.isArray(b.entries) || b.entries.length < 1 || b.entries.length > 50)
    throw new Error("entries must be array of 1-50");
  const entries: SyncEntry[] = b.entries.map((e: unknown, i: number) => {
    if (!e || typeof e !== "object") throw new Error(`Entry ${i} invalid`);
    const entry = e as Record<string, unknown>;
    if (typeof entry.rank !== "number" || typeof entry.wagered !== "number" || typeof entry.prize !== "number")
      throw new Error(`Entry ${i} missing numeric fields`);
    return {
      rank: Math.floor(entry.rank as number),
      username: String(entry.username || "Hidden").slice(0, 100),
      wagered: Number(entry.wagered),
      prize: Number(entry.prize),
      month: String(
        entry.month || new Date().toLocaleString("en-US", { month: "long", year: "numeric" })
      ),
    };
  });
  return { key: b.key as string, entries, dateEnd: typeof b.dateEnd === "string" ? b.dateEnd : null };
}

router.post("/leaderboard/sync", async (req, res) => {
  try {
    const syncKey = process.env.SYNC_KEY || "invictus2026";
    const body = parseSyncBody(req.body);

    if (body.key !== syncKey) {
      res.status(401).json({ error: "Invalid sync key" });
      return;
    }

    await db.delete(leaderboardTable);
    const inserted = await db
      .insert(leaderboardTable)
      .values(
        body.entries.map((e) => ({
          rank: e.rank,
          username: e.username,
          wagered: String(e.wagered),
          prize: String(e.prize),
          month: e.month,
        }))
      )
      .returning();

    if (body.dateEnd) {
      await setSetting("leaderboard_date_end", body.dateEnd);
    }

    await setSetting("leaderboard_last_sync", new Date().toISOString());
    // A fresh manual sync means new leaderboard data was provided — reactivate.
    await setSetting("leaderboard_active", "true");

    req.log.info({ count: inserted.length }, "Leaderboard synced via bookmarklet");
    res.json({ success: true, count: inserted.length });
  } catch (err) {
    req.log.error({ err }, "Leaderboard sync failed");
    res.status(400).json({ error: "Bad request" });
  }
});

// ── POST /leaderboard (single entry) ──────────────────────────────────────
router.post("/leaderboard", async (req, res) => {
  try {
    const body = CreateLeaderboardEntryBody.parse(req.body);

    const existing = await db.select().from(leaderboardTable).orderBy(leaderboardTable.rank);
    const nextRank = existing.length + 1;

    const [entry] = await db
      .insert(leaderboardTable)
      .values({
        rank: nextRank,
        username: body.username,
        wagered: String(body.wagered),
        prize: String(body.prize),
        month: body.month,
      })
      .returning();

    res.status(201).json({
      id: entry.id,
      rank: entry.rank,
      username: entry.username,
      wagered: Number(entry.wagered),
      prize: Number(entry.prize),
      month: entry.month,
      createdAt: entry.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create leaderboard entry");
    res.status(400).json({ error: "Bad request" });
  }
});

// ── PATCH /leaderboard/:id ────────────────────────────────────────────────
router.patch("/leaderboard/:id", async (req, res) => {
  try {
    const { id } = UpdateLeaderboardEntryParams.parse({ id: Number(req.params.id) });
    const body = UpdateLeaderboardEntryBody.parse(req.body);

    const updateData: Partial<typeof leaderboardTable.$inferInsert> = {};
    if (body.username !== undefined) updateData.username = body.username;
    if (body.wagered !== undefined) updateData.wagered = String(body.wagered);
    if (body.prize !== undefined) updateData.prize = String(body.prize);
    if (body.rank !== undefined) updateData.rank = body.rank;

    const [entry] = await db
      .update(leaderboardTable)
      .set(updateData)
      .where(eq(leaderboardTable.id, id))
      .returning();

    if (!entry) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    res.json({
      id: entry.id,
      rank: entry.rank,
      username: entry.username,
      wagered: Number(entry.wagered),
      prize: Number(entry.prize),
      month: entry.month,
      createdAt: entry.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update leaderboard entry");
    res.status(400).json({ error: "Bad request" });
  }
});

// ── DELETE /leaderboard/:id ───────────────────────────────────────────────
router.delete("/leaderboard/:id", async (req, res) => {
  try {
    const { id } = DeleteLeaderboardEntryParams.parse({ id: Number(req.params.id) });

    const [deleted] = await db
      .delete(leaderboardTable)
      .where(eq(leaderboardTable.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Entry not found" });
      return;
    }

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete leaderboard entry");
    res.status(400).json({ error: "Bad request" });
  }
});

export default router;
