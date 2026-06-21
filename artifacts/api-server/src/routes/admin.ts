import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, viewerPointsTable } from "@workspace/db/schema";
import { or, ilike, sql, desc, asc } from "drizzle-orm";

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

    const pointsCol = sql<number>`coalesce(${viewerPointsTable.points}, 0)`.as("points");

    const orderBy = sort === "name"
      ? asc(usersTable.kickUsername)
      : desc(pointsCol);

    const whereClause = search
      ? or(
          ilike(usersTable.kickUsername, `%${search}%`),
          ilike(sql`coalesce(${usersTable.stakeUsername}, '')`, `%${search}%`),
        )
      : undefined;

    const rows = await db
      .select({
        kickId: usersTable.kickId,
        kickUsername: usersTable.kickUsername,
        profilePic: usersTable.profilePic,
        stakeUsername: usersTable.stakeUsername,
        firstSeenAt: usersTable.firstSeenAt,
        lastSeenAt: usersTable.lastSeenAt,
        points: pointsCol,
      })
      .from(usersTable)
      .leftJoin(viewerPointsTable, ilike(viewerPointsTable.username, usersTable.kickUsername))
      .where(whereClause)
      .orderBy(orderBy);

    return res.json({ users: rows, total: rows.length });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch admin users");
    return res.status(500).json({ error: "Internal error" });
  }
});

export default router;
