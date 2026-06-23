import { pgTable, serial, text, integer, timestamp, real } from "drizzle-orm/pg-core";

export const tournamentsTable = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  bracketSize: integer("bracket_size").notNull(),
  status: text("status").notNull().default("setup"), // setup | active | completed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tournamentPlayersTable = pgTable("tournament_players", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull(),
  username: text("username").notNull(),
  profilePic: text("profile_pic"),
  seed: integer("seed").notNull(), // 1-based position in bracket
  addedAt: timestamp("added_at").defaultNow().notNull(),
});

export const tournamentMatchesTable = pgTable("tournament_matches", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull(),
  round: integer("round").notNull(),       // 1-based (1 = first round)
  matchIndex: integer("match_index").notNull(), // 0-based within round
  player1Username: text("player1_username"),
  player2Username: text("player2_username"),
  winnerUsername: text("winner_username"),
  player1Cost: real("player1_cost"),
  player1Win: real("player1_win"),
  player1Multi: real("player1_multi"),
  player2Cost: real("player2_cost"),
  player2Win: real("player2_win"),
  player2Multi: real("player2_multi"),
  player1SlotName: text("player1_slot_name"),
  player2SlotName: text("player2_slot_name"),
  completedAt: timestamp("completed_at"),
});

export type Tournament = typeof tournamentsTable.$inferSelect;
export type TournamentPlayer = typeof tournamentPlayersTable.$inferSelect;
export type TournamentMatch = typeof tournamentMatchesTable.$inferSelect;
