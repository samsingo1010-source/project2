import { Router } from "express";
import { db, leaderboardTable } from "@workspace/db";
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

interface CsgowinUser {
  name: string;
  wagered: number;
  prize: number;
  rank: number;
  hidden: boolean;
}

interface CsgowinLeaderboard {
  id: number;
  periodId: number;
  dateStart: string;
  dateEnd: string;
  prizes: number[];
  users: CsgowinUser[];
}

interface CsgowinResponse {
  leaderboards: CsgowinLeaderboard[];
}

async function fetchLiveLeaderboard(): Promise<{ entries: Array<{ rank: number; username: string; wagered: number; prize: number; month: string }>; dateEnd: string } | null> {
  const apiKey = process.env.CSGOWIN_API_KEY;
  if (!apiKey) return null;

  const response = await fetch("https://api.csgowin.com/api/leaderboard/rekz?period=498", {
    headers: { "x-apikey": apiKey },
  });

  if (!response.ok) {
    const text = await response.text();
    console.error(`csgowin API error ${response.status}: ${text}`);
    return null;
  }

  const data = (await response.json()) as CsgowinResponse;
  const board = data.leaderboards?.[0];
  if (!board) return null;

  const dateStart = new Date(board.dateStart);
  const month = dateStart.toLocaleString("en-US", { month: "long", year: "numeric" });

  const entries = board.users
    .sort((a, b) => b.wagered - a.wagered)
    .slice(0, 10)
    .map((user, index) => ({
      rank: index + 1,
      username: user.hidden ? "Anonymous" : user.name,
      wagered: user.wagered,
      prize: user.prize ?? 0,
      month,
    }));

  return { entries, dateEnd: board.dateEnd };
}

router.get("/leaderboard", async (req, res) => {
  try {
    const live = await fetchLiveLeaderboard();

    if (live) {
      const parsed = ListLeaderboardResponse.parse(
        live.entries.map((e, i) => ({
          id: i + 1,
          rank: e.rank,
          username: e.username,
          wagered: e.wagered,
          prize: e.prize,
          month: e.month,
          createdAt: new Date().toISOString(),
        }))
      );
      return res.json(parsed);
    }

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

router.get("/leaderboard/previous", async (req, res) => {
  try {
    const apiKey = process.env.CSGOWIN_API_KEY;
    if (!apiKey) return res.status(503).json({ error: "API key not configured" });

    const response = await fetch("https://api.csgowin.com/api/leaderboard/rekz?period=498", {
      headers: { "x-apikey": apiKey },
    });

    if (!response.ok) return res.status(502).json({ error: "External API error" });

    const data = (await response.json()) as CsgowinResponse;

    // Find the most recently completed (inactive) leaderboard
    const completed = (data.leaderboards ?? [])
      .filter((b) => !b.active)
      .sort((a, b) => new Date(b.dateStart).getTime() - new Date(a.dateStart).getTime());

    const board = completed[0];
    if (!board) return res.status(404).json({ error: "No previous leaderboard found" });

    const dateStart = new Date(board.dateStart);
    const month = dateStart.toLocaleString("en-US", { month: "long", year: "numeric" });

    const entries = board.users
      .sort((a, b) => b.wagered - a.wagered)
      .slice(0, 10)
      .map((user, index) => ({
        rank: index + 1,
        username: user.hidden ? "Anonymous" : user.name,
        wagered: user.wagered,
        prize: user.prize ?? 0,
      }));

    res.json({ month, dateStart: board.dateStart, dateEnd: board.dateEnd, entries });
  } catch (err) {
    req.log.error({ err }, "Failed to get previous leaderboard");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/leaderboard/stats", async (req, res) => {
  try {
    const live = await fetchLiveLeaderboard();

    if (live) {
      const totalPrizePool = live.entries.reduce((sum, e) => sum + e.prize, 0);
      const topWagered = live.entries.length > 0 ? live.entries[0].wagered : 0;
      const month = live.entries[0]?.month ?? new Date().toLocaleString("en-US", { month: "long", year: "numeric" });

      const parsed = GetLeaderboardStatsResponse.parse({
        month,
        totalPrizePool,
        totalEntries: live.entries.length,
        topWagered,
        endDate: live.dateEnd,
      });
      return res.json(parsed);
    }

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
