import { Router } from "express";
import { db } from "@workspace/db";
import { bonusHuntsTable, bonusHuntEntriesTable } from "@workspace/db/schema";
import { eq, and, isNull, asc } from "drizzle-orm";

const router = Router();
const ADMIN_USERNAMES = ["rekztv", "azlo26"];

function isAdmin(req: import("express").Request): boolean {
  const username = (req as any).session?.user?.username?.toLowerCase();
  return !!username && ADMIN_USERNAMES.includes(username);
}

async function getCurrentHunt() {
  const [hunt] = await db
    .select()
    .from(bonusHuntsTable)
    .orderBy(bonusHuntsTable.createdAt)
    .limit(1);
  return hunt ?? null;
}

// GET /api/bonus-hunt/current
router.get("/bonus-hunt/current", async (req, res) => {
  try {
    const hunt = await getCurrentHunt();
    if (!hunt) return res.json({ hunt: null, entries: [] });
    const entries = await db
      .select()
      .from(bonusHuntEntriesTable)
      .where(eq(bonusHuntEntriesTable.huntId, hunt.id))
      .orderBy(asc(bonusHuntEntriesTable.position));
    return res.json({ hunt, entries });
  } catch (err) {
    req.log.error({ err }, "Failed to get bonus hunt");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/bonus-hunt/create
router.post("/bonus-hunt/create", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { totalCost } = req.body as { totalCost?: number };
  if (!totalCost || totalCost <= 0) return res.status(400).json({ error: "Invalid total cost" });
  try {
    const existing = await getCurrentHunt();
    if (existing) {
      await db.delete(bonusHuntsTable).where(eq(bonusHuntsTable.id, existing.id));
    }
    const [hunt] = await db.insert(bonusHuntsTable).values({ totalCost, status: "collecting" }).returning();
    return res.json({ hunt });
  } catch (err) {
    req.log.error({ err }, "Failed to create bonus hunt");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/bonus-hunt/entry/add
router.post("/bonus-hunt/entry/add", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { slotName, site, baseBet, bonusType } = req.body as {
    slotName?: string; site?: string; baseBet?: number; bonusType?: string;
  };
  if (!slotName?.trim()) return res.status(400).json({ error: "Slot name required" });
  if (!baseBet || baseBet <= 0) return res.status(400).json({ error: "Invalid base bet" });
  const type = bonusType && ["normal", "super", "five_scatter"].includes(bonusType) ? bonusType : "normal";
  try {
    const hunt = await getCurrentHunt();
    if (!hunt || hunt.status !== "collecting") return res.status(400).json({ error: "No active collecting hunt" });
    const existing = await db.select().from(bonusHuntEntriesTable).where(eq(bonusHuntEntriesTable.huntId, hunt.id));
    const position = existing.length;
    const [entry] = await db.insert(bonusHuntEntriesTable)
      .values({ huntId: hunt.id, slotName: slotName.trim(), site: site?.trim() ?? "", baseBet, bonusType: type, position })
      .returning();
    return res.json({ entry });
  } catch (err) {
    req.log.error({ err }, "Failed to add entry");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/bonus-hunt/entry/:id
router.delete("/bonus-hunt/entry/:id", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = parseInt(req.params.id);
  try {
    const hunt = await getCurrentHunt();
    if (!hunt || hunt.status !== "collecting") return res.status(400).json({ error: "Can only remove during collecting" });
    await db.delete(bonusHuntEntriesTable).where(
      and(eq(bonusHuntEntriesTable.id, id), eq(bonusHuntEntriesTable.huntId, hunt.id))
    );
    // Re-number positions
    const remaining = await db.select().from(bonusHuntEntriesTable)
      .where(eq(bonusHuntEntriesTable.huntId, hunt.id))
      .orderBy(asc(bonusHuntEntriesTable.position));
    for (let i = 0; i < remaining.length; i++) {
      await db.update(bonusHuntEntriesTable).set({ position: i }).where(eq(bonusHuntEntriesTable.id, remaining[i].id));
    }
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to remove entry");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/bonus-hunt/start
router.post("/bonus-hunt/start", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const hunt = await getCurrentHunt();
    if (!hunt || hunt.status !== "collecting") return res.status(400).json({ error: "No collecting hunt" });
    const entries = await db.select().from(bonusHuntEntriesTable).where(eq(bonusHuntEntriesTable.huntId, hunt.id));
    if (entries.length === 0) return res.status(400).json({ error: "No slots added" });
    await db.update(bonusHuntsTable).set({ status: "opening" }).where(eq(bonusHuntsTable.id, hunt.id));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to start hunt");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/bonus-hunt/entry/:id/result
router.post("/bonus-hunt/entry/:id/result", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = parseInt(req.params.id);
  const { winAmount } = req.body as { winAmount?: number };
  if (winAmount === undefined || winAmount < 0) return res.status(400).json({ error: "Invalid win amount" });
  try {
    const hunt = await getCurrentHunt();
    if (!hunt || hunt.status !== "opening") return res.status(400).json({ error: "Hunt not in opening phase" });
    await db.update(bonusHuntEntriesTable)
      .set({ winAmount, openedAt: new Date() })
      .where(and(eq(bonusHuntEntriesTable.id, id), eq(bonusHuntEntriesTable.huntId, hunt.id)));
    // Check if all entries are done
    const remaining = await db.select().from(bonusHuntEntriesTable)
      .where(and(eq(bonusHuntEntriesTable.huntId, hunt.id), isNull(bonusHuntEntriesTable.winAmount)));
    if (remaining.length === 0) {
      await db.update(bonusHuntsTable).set({ status: "completed" }).where(eq(bonusHuntsTable.id, hunt.id));
    }
    return res.json({ ok: true, completed: remaining.length === 0 });
  } catch (err) {
    req.log.error({ err }, "Failed to submit result");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/bonus-hunt/reset
router.post("/bonus-hunt/reset", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const hunt = await getCurrentHunt();
    if (hunt) await db.delete(bonusHuntsTable).where(eq(bonusHuntsTable.id, hunt.id));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to reset hunt");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
