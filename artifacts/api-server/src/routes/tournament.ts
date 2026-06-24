import { Router } from "express";
import { db } from "@workspace/db";
import {
  tournamentsTable,
  tournamentPlayersTable,
  tournamentMatchesTable,
  usersTable,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

function isAdmin(req: import("express").Request): boolean {
  const username = req.session?.user?.username?.toLowerCase();
  return !!username && ADMIN_USERNAMES.includes(username);
}

async function getCurrentTournament() {
  const [tournament] = await db
    .select()
    .from(tournamentsTable)
    .where(sql`${tournamentsTable.status} IN ('setup', 'active', 'completed')`)
    .orderBy(tournamentsTable.createdAt)
    .limit(1);
  return tournament ?? null;
}

// GET /api/tournament/current
router.get("/tournament/current", async (req, res) => {
  try {
    const tournament = await getCurrentTournament();
    if (!tournament) return res.json({ tournament: null, players: [], matches: [] });

    const players = await db
      .select()
      .from(tournamentPlayersTable)
      .where(eq(tournamentPlayersTable.tournamentId, tournament.id))
      .orderBy(tournamentPlayersTable.seed);

    const matches = await db
      .select()
      .from(tournamentMatchesTable)
      .where(eq(tournamentMatchesTable.tournamentId, tournament.id))
      .orderBy(tournamentMatchesTable.round, tournamentMatchesTable.matchIndex);

    return res.json({ tournament, players, matches });
  } catch (err) {
    req.log.error({ err }, "Failed to get tournament");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/create
router.post("/tournament/create", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { bracketSize } = req.body as { bracketSize?: number };
  if (![4, 8, 16].includes(bracketSize!)) {
    return res.status(400).json({ error: "bracketSize must be 4, 8, or 16" });
  }
  try {
    // Clear any existing setup/active tournament first
    const existing = await getCurrentTournament();
    if (existing) {
      await db.delete(tournamentsTable).where(eq(tournamentsTable.id, existing.id));
    }
    const [tournament] = await db
      .insert(tournamentsTable)
      .values({ bracketSize: bracketSize!, status: "setup" })
      .returning();
    return res.json({ tournament });
  } catch (err) {
    req.log.error({ err }, "Failed to create tournament");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/player/add
router.post("/tournament/player/add", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { username } = req.body as { username?: string };
  if (!username?.trim()) return res.status(400).json({ error: "username required" });
  const name = username.trim();
  try {
    const tournament = await getCurrentTournament();
    if (!tournament) return res.status(404).json({ error: "No active tournament" });
    if (tournament.status !== "setup") return res.status(400).json({ error: "Tournament already started" });

    const existing = await db
      .select()
      .from(tournamentPlayersTable)
      .where(eq(tournamentPlayersTable.tournamentId, tournament.id));

    if (existing.length >= tournament.bracketSize) {
      return res.status(400).json({ error: "Bracket is full" });
    }
    if (existing.some((p) => p.username.toLowerCase() === name.toLowerCase())) {
      return res.status(400).json({ error: "Player already added" });
    }

    // Try to find profile pic from users table
    const [user] = await db
      .select({ profilePic: usersTable.profilePic })
      .from(usersTable)
      .where(sql`lower(${usersTable.kickUsername}) = lower(${name})`)
      .limit(1);

    const nextSeed = existing.length + 1;
    const [player] = await db
      .insert(tournamentPlayersTable)
      .values({ tournamentId: tournament.id, username: name, profilePic: user?.profilePic ?? null, seed: nextSeed })
      .returning();

    return res.json({ player });
  } catch (err) {
    req.log.error({ err }, "Failed to add player");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/player/remove
router.post("/tournament/player/remove", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const { username } = req.body as { username?: string };
  if (!username) return res.status(400).json({ error: "username required" });
  try {
    const tournament = await getCurrentTournament();
    if (!tournament || tournament.status !== "setup") {
      return res.status(400).json({ error: "No setup tournament" });
    }
    await db
      .delete(tournamentPlayersTable)
      .where(
        and(
          eq(tournamentPlayersTable.tournamentId, tournament.id),
          sql`lower(${tournamentPlayersTable.username}) = lower(${username})`,
        ),
      );
    // Re-number seeds
    const remaining = await db
      .select()
      .from(tournamentPlayersTable)
      .where(eq(tournamentPlayersTable.tournamentId, tournament.id))
      .orderBy(tournamentPlayersTable.seed);
    for (let i = 0; i < remaining.length; i++) {
      await db
        .update(tournamentPlayersTable)
        .set({ seed: i + 1 })
        .where(eq(tournamentPlayersTable.id, remaining[i].id));
    }
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to remove player");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/randomize
router.post("/tournament/randomize", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const tournament = await getCurrentTournament();
    if (!tournament || tournament.status !== "setup") {
      return res.status(400).json({ error: "No setup tournament" });
    }
    const players = await db
      .select()
      .from(tournamentPlayersTable)
      .where(eq(tournamentPlayersTable.tournamentId, tournament.id));

    // Fisher-Yates shuffle seeds
    const seeds = players.map((_, i) => i + 1);
    for (let i = seeds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [seeds[i], seeds[j]] = [seeds[j], seeds[i]];
    }
    for (let i = 0; i < players.length; i++) {
      await db
        .update(tournamentPlayersTable)
        .set({ seed: seeds[i] })
        .where(eq(tournamentPlayersTable.id, players[i].id));
    }
    const updated = await db
      .select()
      .from(tournamentPlayersTable)
      .where(eq(tournamentPlayersTable.tournamentId, tournament.id))
      .orderBy(tournamentPlayersTable.seed);
    return res.json({ players: updated });
  } catch (err) {
    req.log.error({ err }, "Failed to randomize");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/start
router.post("/tournament/start", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const tournament = await getCurrentTournament();
    if (!tournament || tournament.status !== "setup") {
      return res.status(400).json({ error: "No setup tournament" });
    }
    const players = await db
      .select()
      .from(tournamentPlayersTable)
      .where(eq(tournamentPlayersTable.tournamentId, tournament.id))
      .orderBy(tournamentPlayersTable.seed);

    if (players.length !== tournament.bracketSize) {
      return res.status(400).json({ error: `Need exactly ${tournament.bracketSize} players` });
    }

    const totalRounds = Math.log2(tournament.bracketSize);
    const matchInserts: (typeof tournamentMatchesTable.$inferInsert)[] = [];

    for (let r = 1; r <= totalRounds; r++) {
      const matchesInRound = tournament.bracketSize / Math.pow(2, r);
      for (let i = 0; i < matchesInRound; i++) {
        matchInserts.push({
          tournamentId: tournament.id,
          round: r,
          matchIndex: i,
          player1Username: r === 1 ? players[i * 2].username : null,
          player2Username: r === 1 ? players[i * 2 + 1].username : null,
        });
      }
    }

    await db.insert(tournamentMatchesTable).values(matchInserts);
    await db.update(tournamentsTable).set({ status: "active" }).where(eq(tournamentsTable.id, tournament.id));

    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to start tournament");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/match/:id/result
router.post("/tournament/match/:id/result", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const matchId = Number(req.params["id"]);
  const { player1Cost, player1Win, player2Cost, player2Win } = req.body as {
    player1Cost?: number; player1Win?: number;
    player2Cost?: number; player2Win?: number;
  };

  if (!player1Cost || !player1Win || !player2Cost || !player2Win || player1Cost <= 0 || player2Cost <= 0) {
    return res.status(400).json({ error: "All cost/win values required and must be > 0" });
  }

  try {
    const [match] = await db
      .select()
      .from(tournamentMatchesTable)
      .where(eq(tournamentMatchesTable.id, matchId))
      .limit(1);

    if (!match) return res.status(404).json({ error: "Match not found" });
    if (match.winnerUsername) return res.status(400).json({ error: "Match already completed" });
    if (!match.player1Username || !match.player2Username) {
      return res.status(400).json({ error: "Match players not set yet" });
    }

    const [tournament] = await db
      .select()
      .from(tournamentsTable)
      .where(eq(tournamentsTable.id, match.tournamentId))
      .limit(1);

    const multi1 = player1Win / player1Cost;
    const multi2 = player2Win / player2Cost;
    const winner = multi1 >= multi2 ? match.player1Username : match.player2Username;

    await db.update(tournamentMatchesTable).set({
      player1Cost, player1Win, player1Multi: multi1,
      player2Cost, player2Win, player2Multi: multi2,
      winnerUsername: winner,
      completedAt: new Date(),
    }).where(eq(tournamentMatchesTable.id, matchId));

    const totalRounds = Math.log2(tournament.bracketSize);

    if (match.round < totalRounds) {
      // Advance winner to next round
      const nextMatchIndex = Math.floor(match.matchIndex / 2);
      const isPlayer1Slot = match.matchIndex % 2 === 0;
      await db
        .update(tournamentMatchesTable)
        .set(isPlayer1Slot ? { player1Username: winner } : { player2Username: winner })
        .where(
          and(
            eq(tournamentMatchesTable.tournamentId, match.tournamentId),
            eq(tournamentMatchesTable.round, match.round + 1),
            eq(tournamentMatchesTable.matchIndex, nextMatchIndex),
          ),
        );
    } else {
      // Final round done — tournament complete
      await db
        .update(tournamentsTable)
        .set({ status: "completed" })
        .where(eq(tournamentsTable.id, match.tournamentId));
    }

    return res.json({ winner, multi1, multi2 });
  } catch (err) {
    req.log.error({ err }, "Failed to submit match result");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/match/:id/slot-name
router.post("/tournament/match/:id/slot-name", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  const matchId = Number(req.params["id"]);
  const { player, slotName } = req.body as { player?: 1 | 2; slotName?: string };
  if (player !== 1 && player !== 2) return res.status(400).json({ error: "player must be 1 or 2" });
  try {
    const col = player === 1 ? { player1SlotName: slotName?.trim() || null } : { player2SlotName: slotName?.trim() || null };
    await db.update(tournamentMatchesTable).set(col).where(eq(tournamentMatchesTable.id, matchId));
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to save slot name");
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/tournament/reset
router.post("/tournament/reset", async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: "Forbidden" });
  try {
    const tournament = await getCurrentTournament();
    if (tournament) {
      await db.delete(tournamentsTable).where(eq(tournamentsTable.id, tournament.id));
    }
    return res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Failed to reset tournament");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
