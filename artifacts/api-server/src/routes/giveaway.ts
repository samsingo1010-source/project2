import { Router } from "express";
import { db } from "@workspace/db";
import { giveawaysTable, giveawayEntriesTable } from "@workspace/db/schema";
import { eq, or, desc } from "drizzle-orm";
import { setActiveGiveaway } from "../bot/kick-bot";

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

router.get("/giveaway/current", async (req, res) => {
  try {
    const giveaway = await getCurrentGiveaway();
    if (!giveaway) return res.json({ giveaway: null, entries: [] });
    const entries = await db
      .select()
      .from(giveawayEntriesTable)
      .where(eq(giveawayEntriesTable.giveawayId, giveaway.id))
      .orderBy(giveawayEntriesTable.enteredAt);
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

router.post("/giveaway/roll", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const giveaway = await getCurrentGiveaway();
    if (!giveaway) return res.status(404).json({ error: "No active giveaway" });

    const entries = await db
      .select()
      .from(giveawayEntriesTable)
      .where(eq(giveawayEntriesTable.giveawayId, giveaway.id));

    if (!entries.length) return res.status(400).json({ error: "No entries yet" });

    const winner = entries[Math.floor(Math.random() * entries.length)];

    await db
      .update(giveawaysTable)
      .set({ status: "complete", winnerUsername: winner.username, winnerProfilePic: winner.profilePic ?? null })
      .where(eq(giveawaysTable.id, giveaway.id));

    setActiveGiveaway(null);
    return res.json({ winner, entries });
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

router.get("/giveaway/winners", async (req, res) => {
  try {
    const winners = await db
      .select()
      .from(giveawaysTable)
      .where(eq(giveawaysTable.status, "complete"))
      .orderBy(desc(giveawaysTable.createdAt))
      .limit(50);
    return res.json({ winners });
  } catch (err) {
    req.log.error({ err }, "Failed to get winners");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
