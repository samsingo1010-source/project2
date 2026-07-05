import { Router } from "express";
import { db, leaderboardTable } from "@workspace/db";
import { settingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  ListLeaderboardResponse,
  CreateLeaderboardEntryBody,
  GetLeaderboardStatsResponse,
  UpdateLeaderboardEntryParams,
  UpdateLeaderboardEntryBody,
  DeleteLeaderboardEntryParams,
} from "@workspace/api-zod";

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
  res.status(503).json({ error: "Previous results not available" });
});

// ── GET /leaderboard/stats ─────────────────────────────────────────────────
router.get("/leaderboard/stats", async (req, res) => {
  try {
    const entries = await db.select().from(leaderboardTable).orderBy(leaderboardTable.rank);

    const totalPrizePool = entries.reduce((sum, e) => sum + Number(e.prize), 0);
    const totalEntries = entries.length;
    const topWagered = entries.length > 0 ? Number(entries[0].wagered) : 0;
    const month = entries.length > 0
      ? entries[0].month
      : new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

    const dateEndRow = await db.select().from(settingsTable).where(eq(settingsTable.key, "leaderboard_date_end"));
    const storedDateEnd = dateEndRow[0]?.value;

    const parsed = GetLeaderboardStatsResponse.parse({
      month,
      totalPrizePool,
      totalEntries,
      topWagered,
      ...(storedDateEnd ? { endDate: storedDateEnd } : {}),
    });
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Failed to get leaderboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

// ── GET /leaderboard/sync-bookmarklet.js ──────────────────────────────────
router.get("/leaderboard/sync-bookmarklet.js", (req, res) => {
  const syncKey = process.env.SYNC_KEY || "vinnyvh2025";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
  const proto = req.headers["x-forwarded-proto"] || "https";
  const apiBase = `${proto}://${host}/api`;

  const script = `
(function(){
  'use strict';
  var API_BASE = '${apiBase}';
  var SYNC_KEY = '${syncKey}';

  function log(msg){ console.log('[VinnyVH Sync]', msg); }

  /* Method 1 – Vue 3 component tree: walk provides looking for currentRace */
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

  /* Method 2 – DOM table parsing */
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
    if(entries.length < 3){
      var cards = Array.from(document.querySelectorAll('[class*="podium"],[class*="winner"],[class*="first"],[class*="second"],[class*="third"]'));
      cards.forEach(function(card){
        var text = card.innerText;
        var rankMatch = text.match(/#?(\\d)/);
        var nameMatch = text.match(/([A-Za-z0-9_]{3,20})/);
        var amounts = [];
        (text.match(/\\$[\\d,]+(?:\\.\\d{1,2})?/g)||[]).forEach(function(m){ amounts.push(parseFloat(m.replace(/[^0-9.]/g,''))); });
        if(rankMatch && nameMatch && amounts.length >= 2){
          var rank = parseInt(rankMatch[1],10);
          if(!entries.some(function(e){ return e.rank===rank; })){
            entries.push({rank:rank, username:nameMatch[1], wagered:amounts[0], prize:amounts[1]});
          }
        }
      });
    }
    return entries.length>0 ? {leaderboard:entries, end_date:null} : null;
  }

  var race = extractFromVue() || extractFromDOM();
  if(!race || !race.leaderboard || !race.leaderboard.length){
    alert('\\u274C VinnyVH Sync: Could not find leaderboard data.\\nMake sure you are on the correct Gamba VinnyVH leaderboard page and fully loaded.');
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
  if(!confirm('VinnyVH Sync\\nFound '+entries.length+' entries: '+preview+'\\n\\nSync to leaderboard now?')) return;

  fetch(API_BASE+'/leaderboard/sync', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({key:SYNC_KEY, entries:entries, dateEnd:endDate}),
  })
  .then(function(r){ return r.json(); })
  .then(function(d){
    if(d.success) alert('\\u2705 VinnyVH: Synced '+d.count+' entries!');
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

// ── POST /leaderboard/sync ─────────────────────────────────────────────────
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
      month: String(entry.month || new Date().toLocaleString("en-US", { month: "long", year: "numeric" })),
    };
  });
  return { key: b.key as string, entries, dateEnd: typeof b.dateEnd === "string" ? b.dateEnd : null };
}

router.post("/leaderboard/sync", async (req, res) => {
  try {
    const syncKey = process.env.SYNC_KEY || "vinnyvh2025";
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
      await db
        .insert(settingsTable)
        .values({ key: "leaderboard_date_end", value: body.dateEnd })
        .onConflictDoUpdate({ target: settingsTable.key, set: { value: body.dateEnd } });
    }

    await db
      .insert(settingsTable)
      .values({ key: "leaderboard_last_sync", value: new Date().toISOString() })
      .onConflictDoUpdate({ target: settingsTable.key, set: { value: new Date().toISOString() } });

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
