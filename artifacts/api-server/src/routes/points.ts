import { Router } from "express";
import { db } from "@workspace/db";
import { viewerPointsTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/points/top", async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    const rows = await db
      .select()
      .from(viewerPointsTable)
      .orderBy(desc(viewerPointsTable.points))
      .limit(limit);
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch top points");
    res.status(500).json({ error: "Failed to fetch points leaderboard" });
  }
});

router.get("/points/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const rows = await db
      .select()
      .from(viewerPointsTable)
      .where(eq(viewerPointsTable.username, username))
      .limit(1);

    if (!rows[0]) {
      res.json({ username, points: 0 });
      return;
    }

    res.json(rows[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch points for user");
    res.status(500).json({ error: "Failed to fetch points" });
  }
});

export default router;
