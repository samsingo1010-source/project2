import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const giveawaysTable = pgTable("giveaways", {
  id: serial("id").primaryKey(),
  keyword: text("keyword").notNull(),
  status: text("status").notNull().default("active"),
  winnerUsername: text("winner_username"),
  winnerProfilePic: text("winner_profile_pic"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const giveawayEntriesTable = pgTable("giveaway_entries", {
  id: serial("id").primaryKey(),
  giveawayId: integer("giveaway_id").notNull(),
  username: text("username").notNull(),
  profilePic: text("profile_pic"),
  enteredAt: timestamp("entered_at").defaultNow().notNull(),
  wonAt: timestamp("won_at"),
});

export type Giveaway = typeof giveawaysTable.$inferSelect;
export type GiveawayEntry = typeof giveawayEntriesTable.$inferSelect;
