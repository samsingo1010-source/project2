import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, viewerPointsTable, settingsTable } from "@workspace/db/schema";
import { or, ilike, sql, desc, asc, eq, count } from "drizzle-orm";
import { sendTestMessage } from "../bot/kick-bot.js";

const router = Router();

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

function isAdmin(req: import("express").Request): boolean {
  const username = req.session?.user?.username?.toLowerCase();
  return !!username && ADMIN_USERNAMES.includes(username);
}

router.get("/admin/users", async (req, res) => {
  if (!isAdmin(req)) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const sort = typeof req.query.sort === "string" ? req.query.sort : "points";
    const limit = Math.min(Math.max(parseInt(req.query.limit as string) || 10, 1), 100);
    const page = Math.max(parseInt(req.query.page as string) || 1, 1);
    const offset = (page - 1) * limit;

    const pointsCol = sql<number>`coalesce(${viewerPointsTable.points}, 0)`.as("points");

    const orderBy = sort === "name"
      ? asc(usersTable.kickUsername)
      : sort === "x"
        ? asc(sql`coalesce(${usersTable.xUsername}, 'zzz')`)
        : desc(pointsCol);

    const whereClause = search
      ? or(
          ilike(usersTable.kickUsername, `%${search}%`),
          ilike(sql`coalesce(${usersTable.stakeUsername}, '')`, `%${search}%`),
          ilike(sql`coalesce(${usersTable.xUsername}, '')`, `%${search}%`),
        )
      : undefined;

    const [totalRows, rows] = await Promise.all([
      db
        .select({ count: count() })
        .from(usersTable)
        .leftJoin(viewerPointsTable, ilike(viewerPointsTable.username, usersTable.kickUsername))
        .where(whereClause),
      db
        .select({
          kickId: usersTable.kickId,
          kickUsername: usersTable.kickUsername,
          profilePic: usersTable.profilePic,
          stakeUsername: usersTable.stakeUsername,
          xUsername: usersTable.xUsername,
          firstSeenAt: usersTable.firstSeenAt,
          lastSeenAt: usersTable.lastSeenAt,
          points: pointsCol,
        })
        .from(usersTable)
        .leftJoin(viewerPointsTable, ilike(viewerPointsTable.username, usersTable.kickUsername))
        .where(whereClause)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset),
    ]);

    return res.json({ users: rows, total: totalRows[0]?.count ?? 0 });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch admin users");
    return res.status(500).json({ error: "Internal error" });
  }
});

// Admin: set a user's points
router.patch("/admin/users/:kickId/points", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { kickId } = req.params;
  const { points } = req.body as { points?: number };
  if (points == null || !Number.isInteger(points) || points < 0) {
    return res.status(400).json({ error: "points must be a non-negative integer" });
  }
  try {
    const user = await db
      .select({ kickUsername: usersTable.kickUsername })
      .from(usersTable)
      .where(eq(usersTable.kickId, kickId))
      .limit(1);
    if (!user[0]) return res.status(404).json({ error: "User not found" });
    const username = user[0].kickUsername;
    await db
      .insert(viewerPointsTable)
      .values({ username, points })
      .onConflictDoUpdate({ target: viewerPointsTable.username, set: { points } });
    return res.json({ success: true, username, points });
  } catch (err) {
    req.log.error({ err }, "Failed to update user points");
    return res.status(500).json({ error: "Internal error" });
  }
});

// Admin: set bot token directly (for testing without full OAuth)
router.post("/admin/bot/token", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { token } = req.body as { token?: string };
  if (!token || typeof token !== "string" || token.trim().length < 10) {
    return res.status(400).json({ error: "Invalid token" });
  }
  try {
    await db
      .insert(settingsTable)
      .values({ key: "kick_bot_token", value: token.trim() })
      .onConflictDoUpdate({ target: settingsTable.key, set: { value: token.trim(), updatedAt: new Date() } });
    req.log.info("Bot token updated via admin panel");
    return res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to save bot token");
    return res.status(500).json({ error: "Internal error" });
  }
});

// Admin: send a test chat message to verify the bot works
router.post("/admin/bot/test", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const result = await sendTestMessage();
    return res.json(result);
  } catch (err) {
    req.log.error({ err }, "Failed to send test message");
    return res.status(500).json({ error: String(err) });
  }
});

export default router;
