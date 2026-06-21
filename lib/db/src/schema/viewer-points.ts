import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const viewerPointsTable = pgTable("viewer_points", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  points: integer("points").notNull().default(0),
  lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ViewerPoints = typeof viewerPointsTable.$inferSelect;
