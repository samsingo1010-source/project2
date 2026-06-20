import { Router } from "express";
import { db, leaderboardTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListLeaderboardResponse,
  CreateLeaderboardEntryBody,
  GetLeaderboardStatsResponse,
  UpdateLeaderboardEntryParams,
  UpdateLeaderboardEntryBody,
  DeleteLeaderboardEntryParams,
} from "@workspace/api-zod";

const router = Router();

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

router.get("/leaderboard/stats", async (req, res) => {
  try {
    const entries = await db.select().from(leaderboardTable).orderBy(leaderboardTable.rank);

    const totalPrizePool = entries.reduce((sum, e) => sum + Number(e.prize), 0);
    const totalEntries = entries.length;
    const topWagered = entries.length > 0 ? Number(entries[0].wagered) : 0;
    const month = entries.length > 0 ? entries[0].month : new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

    const parsed = GetLeaderboardStatsResponse.parse({
      month,
      totalPrizePool,
      totalEntries,
      topWagered,
    });
    res.json(parsed);
  } catch (err) {
    req.log.error({ err }, "Failed to get leaderboard stats");
    res.status(500).json({ error: "Internal server error" });
  }
});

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
      return res.status(404).json({ error: "Entry not found" });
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

router.delete("/leaderboard/:id", async (req, res) => {
  try {
    const { id } = DeleteLeaderboardEntryParams.parse({ id: Number(req.params.id) });

    const [deleted] = await db
      .delete(leaderboardTable)
      .where(eq(leaderboardTable.id, id))
      .returning();

    if (!deleted) {
      return res.status(404).json({ error: "Entry not found" });
    }

    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete leaderboard entry");
    res.status(400).json({ error: "Bad request" });
  }
});

export default router;
