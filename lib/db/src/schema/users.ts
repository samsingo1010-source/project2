import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  kickId: text("kick_id").primaryKey(),
  kickUsername: text("kick_username").notNull(),
  profilePic: text("profile_pic"),
  stakeUsername: text("stake_username"),
  xUsername: text("x_username"),
  firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof usersTable.$inferSelect;
