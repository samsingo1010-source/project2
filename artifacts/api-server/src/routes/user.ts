import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.put("/user/stake", async (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const { stakeUsername } = req.body as { stakeUsername?: string };
  const trimmed = typeof stakeUsername === "string" ? stakeUsername.trim() : "";
  const kickId = String(req.session.user.id);

  try {
    await db
      .update(usersTable)
      .set({ stakeUsername: trimmed || null })
      .where(eq(usersTable.kickId, kickId));

    return res.json({ success: true, stakeUsername: trimmed || null });
  } catch (err) {
    req.log.error({ err }, "Failed to update stake username");
    return res.status(500).json({ error: "Internal error" });
  }
});

router.put("/user/x", async (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const { xUsername } = req.body as { xUsername?: string };
  let trimmed = typeof xUsername === "string" ? xUsername.trim() : "";
  if (trimmed.startsWith("@")) trimmed = trimmed.slice(1);
  const kickId = String(req.session.user.id);

  try {
    await db
      .update(usersTable)
      .set({ xUsername: trimmed || null })
      .where(eq(usersTable.kickId, kickId));

    return res.json({ success: true, xUsername: trimmed || null });
  } catch (err) {
    req.log.error({ err }, "Failed to update X username");
    return res.status(500).json({ error: "Internal error" });
  }
});

router.get("/user/me", async (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const kickId = String(req.session.user.id);

  try {
    const rows = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.kickId, kickId))
      .limit(1);

    return res.json(rows[0] ?? null);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch user profile");
    return res.status(500).json({ error: "Internal error" });
  }
});

export default router;
