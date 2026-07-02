import { pgTable, serial, text, numeric, integer, boolean, timestamp } from "drizzle-orm/pg-core";

export const shopItemsTable = pgTable("shop_items", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  label: text("label").notNull(),
  value: numeric("value", { precision: 10, scale: 2 }).notNull(),
  pointsCost: integer("points_cost").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shopRedemptionsTable = pgTable("shop_redemptions", {
  id: serial("id").primaryKey(),
  shopItemId: integer("shop_item_id").notNull().references(() => shopItemsTable.id),
  kickId: text("kick_id").notNull(),
  kickUsername: text("kick_username").notNull(),
  stakeUsername: text("stake_username"),
  slotName: text("slot_name"),
  kenoNumbers: text("keno_numbers"),
  kenoVolatility: text("keno_volatility"),
  minesCount: integer("mines_count"),
  minesGames: integer("mines_games"),
  minesPicks: text("mines_picks"),
  status: text("status").notNull().default("pending"),
  payoutAmount: numeric("payout_amount", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export type ShopItem = typeof shopItemsTable.$inferSelect;
export type ShopRedemption = typeof shopRedemptionsTable.$inferSelect;
