import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { or, ilike, sql } from "drizzle-orm";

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

    const rows = search
      ? await db
          .select()
          .from(usersTable)
          .where(
            or(
              ilike(usersTable.kickUsername, `%${search}%`),
              ilike(sql`coalesce(${usersTable.stakeUsername}, '')`, `%${search}%`),
            ),
          )
          .orderBy(usersTable.lastSeenAt)
      : await db.select().from(usersTable).orderBy(usersTable.lastSeenAt);

    return res.json({ users: rows, total: rows.length });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch admin users");
    return res.status(500).json({ error: "Internal error" });
  }
});

export default router;
