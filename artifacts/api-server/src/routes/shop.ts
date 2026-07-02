import { Router } from "express";
import { db } from "@workspace/db";
import { shopItemsTable, shopRedemptionsTable, viewerPointsTable, usersTable } from "@workspace/db/schema";
import { eq, desc, sql } from "drizzle-orm";

const router = Router();

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

function isAdmin(req: import("express").Request): boolean {
  const username = req.session?.user?.username?.toLowerCase();
  return !!username && ADMIN_USERNAMES.includes(username);
}

// Public: list active shop items
router.get("/shop/items", async (req, res) => {
  try {
    const items = await db
      .select()
      .from(shopItemsTable)
      .where(eq(shopItemsTable.active, true))
      .orderBy(desc(shopItemsTable.createdAt));
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch shop items");
    res.status(500).json({ error: "Internal error" });
  }
});

// Authenticated: purchase an item
router.post("/shop/redeem", async (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const { itemId, slotName, kenoNumbers, kenoVolatility, minesCount, minesGames } = req.body as {
    itemId?: number;
    slotName?: string;
    kenoNumbers?: number[];
    kenoVolatility?: string;
    minesCount?: number;
    minesGames?: number;
  };
  if (!itemId) return res.status(400).json({ error: "itemId required" });

  const kickId = String(req.session.user.id);
  const kickUsername = req.session.user.username;

  try {
    // Fetch item
    const items = await db
      .select()
      .from(shopItemsTable)
      .where(eq(shopItemsTable.id, itemId))
      .limit(1);

    const item = items[0];
    if (!item || !item.active) {
      return res.status(404).json({ error: "Item not found or unavailable" });
    }

    if (item.type === "slot_call" && !slotName?.trim()) {
      return res.status(400).json({ error: "slotName required for slot calls" });
    }

    if (item.type === "keno_call") {
      if (!Array.isArray(kenoNumbers) || kenoNumbers.length < 3 || kenoNumbers.length > 10) {
        return res.status(400).json({ error: "Pick between 3 and 10 keno numbers" });
      }
      if (!kenoNumbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 40)) {
        return res.status(400).json({ error: "Keno numbers must be integers between 1 and 40" });
      }
      if (!["low", "medium", "high"].includes(kenoVolatility ?? "")) {
        return res.status(400).json({ error: "kenoVolatility must be low, medium, or high" });
      }
    }

    if (item.type === "mines_game") {
      if (!Number.isInteger(minesCount) || (minesCount as number) < 1 || (minesCount as number) > 24) {
        return res.status(400).json({ error: "minesCount must be an integer between 1 and 24" });
      }
      if (![5, 10, 25].includes(minesGames as number)) {
        return res.status(400).json({ error: "minesGames must be 5, 10, or 25" });
      }
      const picks = req.body?.minesPicks;
      if (!Array.isArray(picks) || picks.length < 1) {
        return res.status(400).json({ error: "Select at least 1 diamond" });
      }
      if (!picks.every((p) => Number.isInteger(p) && p >= 0 && p <= 24)) {
        return res.status(400).json({ error: "Invalid pick positions" });
      }
      if ((minesCount as number) + picks.length > 25) {
        return res.status(400).json({ error: "Too many picks for this bomb count" });
      }
    }

    // Fetch user's stake username
    const userRows = await db
      .select({ stakeUsername: usersTable.stakeUsername })
      .from(usersTable)
      .where(eq(usersTable.kickId, kickId))
      .limit(1);
    const stakeUsername = userRows[0]?.stakeUsername ?? null;

    if (!stakeUsername) {
      return res.status(400).json({ error: "You must connect a Stake username before redeeming." });
    }

    // Fetch user points
    const pointRows = await db
      .select()
      .from(viewerPointsTable)
      .where(eq(viewerPointsTable.username, kickUsername))
      .limit(1);

    const currentPoints = pointRows[0]?.points ?? 0;
    if (currentPoints < item.pointsCost) {
      return res.status(400).json({ error: "Not enough points", current: currentPoints, required: item.pointsCost });
    }

    // Deduct points
    await db
      .update(viewerPointsTable)
      .set({ points: sql`${viewerPointsTable.points} - ${item.pointsCost}` })
      .where(eq(viewerPointsTable.username, kickUsername));

    // Create redemption
    const redemption = await db
      .insert(shopRedemptionsTable)
      .values({
        shopItemId: item.id,
        kickId,
        kickUsername,
        stakeUsername,
        slotName: slotName?.trim() ?? null,
        kenoNumbers: kenoNumbers ? JSON.stringify(kenoNumbers.sort((a, b) => a - b)) : null,
        kenoVolatility: kenoVolatility ?? null,
        minesCount: minesCount ?? null,
        minesGames: minesGames ?? null,
        minesPicks: req.body?.minesPicks ? JSON.stringify(req.body.minesPicks) : null,
        status: "pending",
      })
      .returning();

    res.json({ success: true, redemption: redemption[0], pointsSpent: item.pointsCost });
  } catch (err) {
    req.log.error({ err }, "Failed to redeem shop item");
    res.status(500).json({ error: "Internal error" });
  }
});

// Authenticated: get own redemption history
router.get("/shop/my-redemptions", async (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  const kickId = String(req.session.user.id);
  try {
    const rows = await db
      .select({
        id: shopRedemptionsTable.id,
        status: shopRedemptionsTable.status,
        slotName: shopRedemptionsTable.slotName,
        kenoNumbers: shopRedemptionsTable.kenoNumbers,
        kenoVolatility: shopRedemptionsTable.kenoVolatility,
        minesCount: shopRedemptionsTable.minesCount,
        minesGames: shopRedemptionsTable.minesGames,
        minesPicks: shopRedemptionsTable.minesPicks,
        stakeUsername: shopRedemptionsTable.stakeUsername,
        payoutAmount: shopRedemptionsTable.payoutAmount,
        createdAt: shopRedemptionsTable.createdAt,
        completedAt: shopRedemptionsTable.completedAt,
        itemLabel: shopItemsTable.label,
        itemType: shopItemsTable.type,
        itemValue: shopItemsTable.value,
        itemPointsCost: shopItemsTable.pointsCost,
      })
      .from(shopRedemptionsTable)
      .innerJoin(shopItemsTable, eq(shopRedemptionsTable.shopItemId, shopItemsTable.id))
      .where(eq(shopRedemptionsTable.kickId, kickId))
      .orderBy(desc(shopRedemptionsTable.createdAt));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch user redemptions");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: list all shop items (including inactive)
router.get("/admin/shop/items", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const items = await db
      .select()
      .from(shopItemsTable)
      .orderBy(desc(shopItemsTable.createdAt));
    res.json(items);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch admin shop items");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: create shop item
router.post("/admin/shop/items", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { type, label, value, pointsCost } = req.body as {
    type?: string; label?: string; value?: number; pointsCost?: number;
  };
  if (!type || !label || value == null || pointsCost == null) {
    return res.status(400).json({ error: "type, label, value, pointsCost required" });
  }
  if (!["money_tip", "slot_call", "bj_hand", "keno_call", "mines_game"].includes(type)) {
    return res.status(400).json({ error: "type must be money_tip, slot_call, bj_hand, keno_call, or mines_game" });
  }
  try {
    const rows = await db
      .insert(shopItemsTable)
      .values({ type, label, value: String(value), pointsCost, active: true })
      .returning();
    res.json(rows[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to create shop item");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: toggle item active/inactive
router.patch("/admin/shop/items/:id", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = Number(req.params.id);
  const { active, label, value, pointsCost } = req.body as {
    active?: boolean; label?: string; value?: number; pointsCost?: number;
  };
  try {
    const set: Record<string, unknown> = {};
    if (active !== undefined) set.active = active;
    if (label !== undefined) set.label = label;
    if (value !== undefined) set.value = String(value);
    if (pointsCost !== undefined) set.pointsCost = pointsCost;
    const rows = await db
      .update(shopItemsTable)
      .set(set)
      .where(eq(shopItemsTable.id, id))
      .returning();
    res.json(rows[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to update shop item");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: delete shop item (cascades through redemptions)
router.delete("/admin/shop/items/:id", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = Number(req.params.id);
  try {
    await db.delete(shopRedemptionsTable).where(eq(shopRedemptionsTable.shopItemId, id));
    await db.delete(shopItemsTable).where(eq(shopItemsTable.id, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Failed to delete shop item");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: list all redemptions (with item info)
router.get("/admin/shop/redemptions", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const rows = await db
      .select({
        id: shopRedemptionsTable.id,
        kickId: shopRedemptionsTable.kickId,
        kickUsername: shopRedemptionsTable.kickUsername,
        stakeUsername: shopRedemptionsTable.stakeUsername,
        slotName: shopRedemptionsTable.slotName,
        kenoNumbers: shopRedemptionsTable.kenoNumbers,
        kenoVolatility: shopRedemptionsTable.kenoVolatility,
        minesCount: shopRedemptionsTable.minesCount,
        minesGames: shopRedemptionsTable.minesGames,
        minesPicks: shopRedemptionsTable.minesPicks,
        status: shopRedemptionsTable.status,
        payoutAmount: shopRedemptionsTable.payoutAmount,
        createdAt: shopRedemptionsTable.createdAt,
        completedAt: shopRedemptionsTable.completedAt,
        itemId: shopItemsTable.id,
        itemLabel: shopItemsTable.label,
        itemType: shopItemsTable.type,
        itemValue: shopItemsTable.value,
        itemPointsCost: shopItemsTable.pointsCost,
      })
      .from(shopRedemptionsTable)
      .innerJoin(shopItemsTable, eq(shopRedemptionsTable.shopItemId, shopItemsTable.id))
      .orderBy(desc(shopRedemptionsTable.createdAt));
    res.json(rows);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch redemptions");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: mark redemption complete
router.patch("/admin/shop/redemptions/:id/complete", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = Number(req.params.id);
  const payoutAmount = req.body?.payoutAmount != null ? String(req.body.payoutAmount) : null;
  try {
    const rows = await db
      .update(shopRedemptionsTable)
      .set({ status: "completed", completedAt: new Date(), ...(payoutAmount ? { payoutAmount } : {}) })
      .where(eq(shopRedemptionsTable.id, id))
      .returning();
    res.json(rows[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to complete redemption");
    res.status(500).json({ error: "Internal error" });
  }
});

// Admin: decline redemption (refund points)
router.patch("/admin/shop/redemptions/:id/decline", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = Number(req.params.id);
  try {
    // Fetch redemption + item cost
    const rows = await db
      .select({
        id: shopRedemptionsTable.id,
        kickUsername: shopRedemptionsTable.kickUsername,
        status: shopRedemptionsTable.status,
        pointsCost: shopItemsTable.pointsCost,
      })
      .from(shopRedemptionsTable)
      .innerJoin(shopItemsTable, eq(shopRedemptionsTable.shopItemId, shopItemsTable.id))
      .where(eq(shopRedemptionsTable.id, id))
      .limit(1);

    const redemption = rows[0];
    if (!redemption) return res.status(404).json({ error: "Redemption not found" });
    if (redemption.status !== "pending") {
      return res.status(400).json({ error: "Only pending redemptions can be declined" });
    }

    // Refund points
    await db
      .update(viewerPointsTable)
      .set({ points: sql`${viewerPointsTable.points} + ${redemption.pointsCost}` })
      .where(eq(viewerPointsTable.username, redemption.kickUsername));

    // Mark declined
    const updated = await db
      .update(shopRedemptionsTable)
      .set({ status: "declined", completedAt: new Date() })
      .where(eq(shopRedemptionsTable.id, id))
      .returning();

    res.json(updated[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to decline redemption");
    res.status(500).json({ error: "Internal error" });
  }
});

// Keep backward compat with old PATCH /admin/shop/redemptions/:id
router.patch("/admin/shop/redemptions/:id", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const id = Number(req.params.id);
  try {
    const rows = await db
      .update(shopRedemptionsTable)
      .set({ status: "completed", completedAt: new Date() })
      .where(eq(shopRedemptionsTable.id, id))
      .returning();
    res.json(rows[0]);
  } catch (err) {
    req.log.error({ err }, "Failed to complete redemption");
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
