import { Router } from "express";
import { db } from "@workspace/db";
import { giveawaysTable, giveawayEntriesTable, usersTable } from "@workspace/db/schema";
import { eq, or, desc, isNull, isNotNull, sql } from "drizzle-orm";
import { setActiveGiveaway, getWinnerMessages } from "../bot/kick-bot";

const router = Router();

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

function isAdmin(req: import("express").Request): boolean {
  const username = req.session?.user?.username?.toLowerCase();
  return !!username && ADMIN_USERNAMES.includes(username);
}

async function getCurrentGiveaway() {
  const [giveaway] = await db
    .select()
    .from(giveawaysTable)
    .where(or(eq(giveawaysTable.status, "active"), eq(giveawaysTable.status, "stopped")))
    .orderBy(desc(giveawaysTable.createdAt))
    .limit(1);
  return giveaway ?? null;
}

// Active entries only (not yet won)
router.get("/giveaway/current", async (req, res) => {
  try {
    const giveaway = await getCurrentGiveaway();
    if (!giveaway) return res.json({ giveaway: null, entries: [] });
    const entries = await db
      .select({
        id: giveawayEntriesTable.id,
        giveawayId: giveawayEntriesTable.giveawayId,
        username: giveawayEntriesTable.username,
        profilePic: sql<string | null>`coalesce(${giveawayEntriesTable.profilePic}, ${usersTable.profilePic})`,
        enteredAt: giveawayEntriesTable.enteredAt,
        wonAt: giveawayEntriesTable.wonAt,
      })
      .from(giveawayEntriesTable)
      .leftJoin(usersTable, sql`lower(${usersTable.kickUsername}) = lower(${giveawayEntriesTable.username})`)
      .where(eq(giveawayEntriesTable.giveawayId, giveaway.id))
      .orderBy(giveawayEntriesTable.enteredAt);
    // Return all entries; client distinguishes won vs active via wonAt
    return res.json({ giveaway, entries });
  } catch (err) {
    req.log.error({ err }, "Failed to get giveaway");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/giveaway/start", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { keyword } = req.body as { keyword?: string };
  if (!keyword?.trim()) return res.status(400).json({ error: "Keyword is required" });

  try {
    await db
      .update(giveawaysTable)
      .set({ status: "stopped" })
      .where(eq(giveawaysTable.status, "active"));

    const [giveaway] = await db
      .insert(giveawaysTable)
      .values({ keyword: keyword.trim().toLowerCase(), status: "active" })
      .returning();

    setActiveGiveaway({ id: giveaway.id, keyword: giveaway.keyword });
    return res.json({ giveaway });
  } catch (err) {
    req.log.error({ err }, "Failed to start giveaway");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/giveaway/stop", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    await db
      .update(giveawaysTable)
      .set({ status: "stopped" })
      .where(eq(giveawaysTable.status, "active"));
    setActiveGiveaway(null);
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to stop giveaway");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Roll: pick random active entry, stamp won_at, keep giveaway alive
router.post("/giveaway/roll", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const giveaway = await getCurrentGiveaway();
    if (!giveaway) return res.status(404).json({ error: "No active giveaway" });

    const activeEntries = await db
      .select()
      .from(giveawayEntriesTable)
      .where(
        eq(giveawayEntriesTable.giveawayId, giveaway.id),
      )
      .orderBy(giveawayEntriesTable.enteredAt);

    const pool = activeEntries.filter((e) => e.wonAt === null);
    if (!pool.length) return res.status(400).json({ error: "No entries left" });

    const winner = pool[Math.floor(Math.random() * pool.length)];

    await db
      .update(giveawayEntriesTable)
      .set({ wonAt: new Date() })
      .where(eq(giveawayEntriesTable.id, winner.id));

    // Return remaining active entries (won_at still null)
    const remaining = pool.filter((e) => e.id !== winner.id);

    return res.json({ winner: { ...winner, wonAt: new Date().toISOString() }, entries: remaining });
  } catch (err) {
    req.log.error({ err }, "Failed to roll giveaway");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/giveaway/clear", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const allGiveaways = await db.select({ id: giveawaysTable.id }).from(giveawaysTable);
    for (const g of allGiveaways) {
      await db.delete(giveawayEntriesTable).where(eq(giveawayEntriesTable.giveawayId, g.id));
    }
    await db.delete(giveawaysTable);
    setActiveGiveaway(null);
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to clear giveaway");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Winners: all entries that have been rolled, newest first
router.get("/giveaway/winners", async (req, res) => {
  try {
    const rows = await db
      .select({
        id: giveawayEntriesTable.id,
        username: giveawayEntriesTable.username,
        profilePic: sql<string | null>`coalesce(${giveawayEntriesTable.profilePic}, ${usersTable.profilePic})`,
        wonAt: giveawayEntriesTable.wonAt,
        keyword: giveawaysTable.keyword,
        stakeUsername: usersTable.stakeUsername,
      })
      .from(giveawayEntriesTable)
      .innerJoin(giveawaysTable, eq(giveawayEntriesTable.giveawayId, giveawaysTable.id))
      .leftJoin(usersTable, sql`lower(${usersTable.kickUsername}) = lower(${giveawayEntriesTable.username})`)
      .where(isNotNull(giveawayEntriesTable.wonAt))
      .orderBy(desc(giveawayEntriesTable.wonAt))
      .limit(50);
    return res.json({ winners: rows });
  } catch (err) {
    req.log.error({ err }, "Failed to get winners");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/giveaway/winner-chat — messages from a specific user since a timestamp
router.get("/giveaway/winner-chat", (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const username = typeof req.query["username"] === "string" ? req.query["username"] : "";
  const since = Number(req.query["since"] ?? 0);
  if (!username) return res.status(400).json({ error: "username required" });
  const messages = getWinnerMessages(username, since);
  return res.json({ messages });
});

export default router;
