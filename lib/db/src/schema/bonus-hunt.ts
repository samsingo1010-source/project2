import { pgTable, serial, text, integer, timestamp, real } from "drizzle-orm/pg-core";

export const bonusHuntsTable = pgTable("bonus_hunts", {
  id: serial("id").primaryKey(),
  totalCost: real("total_cost").notNull(),
  status: text("status").notNull().default("collecting"), // collecting | opening | completed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bonusHuntEntriesTable = pgTable("bonus_hunt_entries", {
  id: serial("id").primaryKey(),
  huntId: integer("hunt_id").notNull(),
  slotName: text("slot_name").notNull(),
  site: text("site").notNull().default(""),
  baseBet: real("base_bet").notNull(),
  bonusType: text("bonus_type").notNull().default("normal"), // normal | super | five_scatter
  winAmount: real("win_amount"),
  position: integer("position").notNull().default(0),
  openedAt: timestamp("opened_at"),
});

export type BonusHunt = typeof bonusHuntsTable.$inferSelect;
export type BonusHuntEntry = typeof bonusHuntEntriesTable.$inferSelect;
