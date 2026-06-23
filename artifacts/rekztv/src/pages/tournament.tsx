import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, Plus, Trash2, Trophy, Play, RotateCcw, ChevronRight, Swords, Gamepad2, Pencil } from "lucide-react";
import { proxyImage } from "@/lib/proxy-image";
import { useAuth } from "@/hooks/use-auth";

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

// ── Types ─────────────────────────────────────────────────────────────────────
interface Tournament { id: number; bracketSize: number; status: string; createdAt: string }
interface TournamentPlayer { id: number; tournamentId: number; username: string; profilePic: string | null; seed: number }
interface TournamentMatch {
  id: number; tournamentId: number; round: number; matchIndex: number;
  player1Username: string | null; player2Username: string | null; winnerUsername: string | null;
  player1Cost: number | null; player1Win: number | null; player1Multi: number | null;
  player2Cost: number | null; player2Win: number | null; player2Multi: number | null;
  player1SlotName?: string | null; player2SlotName?: string | null;
  completedAt: string | null;
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ username, profilePic, size = 36 }: { username: string; profilePic?: string | null; size?: number }) {
  const [err, setErr] = useState(false);
  const hue = [...username].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  const src = profilePic ? proxyImage(profilePic) : null;
  if (src && !err) {
    return <img src={src} alt={username} onError={() => setErr(true)} className="rounded-full object-cover border border-white/20 shrink-0" style={{ width: size, height: size }} />;
  }
  return (
    <div className="rounded-full flex items-center justify-center text-white font-bold border border-white/20 shrink-0"
      style={{ width: size, height: size, background: `hsl(${hue},60%,38%)`, fontSize: size * 0.36 }}>
      {username.slice(0, 2).toUpperCase()}
    </div>
  );
}

// ── Match Result Form ─────────────────────────────────────────────────────────
function MatchResultForm({
  match, players, isAdmin, onSubmit, busy,
}: {
  match: TournamentMatch;
  players: TournamentPlayer[];
  isAdmin: boolean;
  onSubmit: (matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) => void;
  busy: boolean;
}) {
  const [p1Cost, setP1Cost] = useState("");
  const [p1Win, setP1Win] = useState("");
  const [p2Cost, setP2Cost] = useState("");
  const [p2Win, setP2Win] = useState("");

  const p1Multi = p1Cost && p1Win && Number(p1Cost) > 0 ? (Number(p1Win) / Number(p1Cost)) : null;
  const p2Multi = p2Cost && p2Win && Number(p2Cost) > 0 ? (Number(p2Win) / Number(p2Cost)) : null;

  const ready = p1Multi !== null && p2Multi !== null;
  const p1Leads = p1Multi !== null && p2Multi !== null && p1Multi >= p2Multi;
  const projected = ready ? (p1Leads ? match.player1Username : match.player2Username) : null;

  const playerMap = new Map(players.map((p) => [p.username?.toLowerCase(), p]));
  const p1 = match.player1Username ? playerMap.get(match.player1Username.toLowerCase()) : null;
  const p2 = match.player2Username ? playerMap.get(match.player2Username.toLowerCase()) : null;

  function handleSubmit() {
    if (!ready) return;
    onSubmit(match.id, Number(p1Cost), Number(p1Win), Number(p2Cost), Number(p2Win));
    setP1Cost(""); setP1Win(""); setP2Cost(""); setP2Win("");
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {/* Player 1 */}
        <div className={`rounded-xl p-3 border transition-colors ${p1Leads && ready ? "border-primary/50 bg-primary/5" : "border-white/8 bg-white/[0.02]"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Avatar username={match.player1Username!} profilePic={p1?.profilePic} size={28} />
            <span className="text-xs font-semibold truncate text-foreground">{match.player1Username}</span>
            {p1Leads && ready && <Trophy className="w-3 h-3 text-primary ml-auto shrink-0" />}
          </div>
          <PlayerSlotName matchId={match.id} player={1} slotName={match.player1SlotName} isAdmin={isAdmin} />
          <div className="space-y-1.5 mt-2">
            <div>
              <label className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Bonus Cost ($)</label>
              <input type="number" min="0.01" step="0.01" value={p1Cost} onChange={(e) => setP1Cost(e.target.value)}
                className="w-full mt-0.5 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-foreground outline-none focus:border-primary/50" placeholder="0.00" />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Bonus Win ($)</label>
              <input type="number" min="0" step="0.01" value={p1Win} onChange={(e) => setP1Win(e.target.value)}
                className="w-full mt-0.5 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-foreground outline-none focus:border-primary/50" placeholder="0.00" />
            </div>
          </div>
          {p1Multi !== null && (
            <div className={`mt-2 text-center text-sm font-bold ${p1Leads && ready ? "text-primary" : "text-muted-foreground"}`}>
              {p1Multi.toFixed(2)}x
            </div>
          )}
        </div>

        {/* Player 2 */}
        <div className={`rounded-xl p-3 border transition-colors ${!p1Leads && ready ? "border-primary/50 bg-primary/5" : "border-white/8 bg-white/[0.02]"}`}>
          <div className="flex items-center gap-2 mb-1">
            <Avatar username={match.player2Username!} profilePic={p2?.profilePic} size={28} />
            <span className="text-xs font-semibold truncate text-foreground">{match.player2Username}</span>
            {!p1Leads && ready && <Trophy className="w-3 h-3 text-primary ml-auto shrink-0" />}
          </div>
          <PlayerSlotName matchId={match.id} player={2} slotName={match.player2SlotName} isAdmin={isAdmin} />
          <div className="space-y-1.5 mt-2">
            <div>
              <label className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Bonus Cost ($)</label>
              <input type="number" min="0.01" step="0.01" value={p2Cost} onChange={(e) => setP2Cost(e.target.value)}
                className="w-full mt-0.5 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-foreground outline-none focus:border-primary/50" placeholder="0.00" />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">Bonus Win ($)</label>
              <input type="number" min="0" step="0.01" value={p2Win} onChange={(e) => setP2Win(e.target.value)}
                className="w-full mt-0.5 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs text-foreground outline-none focus:border-primary/50" placeholder="0.00" />
            </div>
          </div>
          {p2Multi !== null && (
            <div className={`mt-2 text-center text-sm font-bold ${!p1Leads && ready ? "text-primary" : "text-muted-foreground"}`}>
              {p2Multi.toFixed(2)}x
            </div>
          )}
        </div>
      </div>

      {projected && (
        <p className="text-center text-xs text-muted-foreground">
          Winner: <span className="text-primary font-semibold">{projected}</span>
        </p>
      )}

      <button onClick={handleSubmit} disabled={!ready || busy}
        className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2 text-sm font-semibold transition-colors">
        <Trophy className="w-4 h-4" />
        Confirm Winner
      </button>
    </div>
  );
}

// ── Per-player Slot Name ──────────────────────────────────────────────────────
function PlayerSlotName({
  matchId, player, slotName, isAdmin,
}: {
  matchId: number;
  player: 1 | 2;
  slotName?: string | null;
  isAdmin: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(slotName ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => { setValue(slotName ?? ""); }, [slotName]);

  async function save() {
    setSaving(true);
    await fetch(`/api/tournament/match/${matchId}/slot-name`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player, slotName: value }),
    });
    setSaving(false);
    setEditing(false);
  }

  if (!isAdmin && !slotName) return null;

  if (isAdmin && editing) {
    return (
      <div className="flex items-center gap-1 mt-1.5">
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
          placeholder="Slot name…"
          className="flex-1 bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-foreground placeholder:text-muted-foreground/30 outline-none focus:border-primary/40 min-w-0"
        />
        <button onClick={save} disabled={saving}
          className="text-[10px] px-1 py-0.5 rounded bg-primary/20 text-primary font-medium disabled:opacity-40">
          {saving ? "…" : "✓"}
        </button>
        <button onClick={() => setEditing(false)} className="text-[10px] px-1 py-0.5 rounded bg-white/5 text-muted-foreground">✕</button>
      </div>
    );
  }

  return (
    <button
      onClick={isAdmin ? () => setEditing(true) : undefined}
      className={`flex items-center gap-1 mt-1.5 w-full text-left group ${isAdmin ? "cursor-pointer" : "cursor-default"}`}
    >
      <Gamepad2 className="w-2.5 h-2.5 text-muted-foreground/40 shrink-0" />
      <span className="text-[11px] text-muted-foreground/50 truncate italic leading-none">
        {slotName || <span className="opacity-30">add slot…</span>}
      </span>
      {isAdmin && <Pencil className="w-2 h-2 text-muted-foreground/20 opacity-0 group-hover:opacity-100 ml-auto shrink-0 transition-opacity" />}
    </button>
  );
}

// ── Match Card ────────────────────────────────────────────────────────────────
function MatchCard({
  match, players, isActive, isAdmin, onSubmit, busy,
}: {
  match: TournamentMatch;
  players: TournamentPlayer[];
  isActive: boolean;
  isAdmin: boolean;
  onSubmit: (matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) => void;
  busy: boolean;
}) {
  const playerMap = new Map(players.map((p) => [p.username?.toLowerCase(), p]));
  const p1 = match.player1Username ? playerMap.get(match.player1Username.toLowerCase()) : null;
  const p2 = match.player2Username ? playerMap.get(match.player2Username.toLowerCase()) : null;
  const done = !!match.winnerUsername;
  const waiting = !match.player1Username || !match.player2Username;

  return (
    <div className={`rounded-xl border p-3 transition-all ${
      isActive && !done ? "border-primary/40 bg-primary/5 shadow-lg shadow-primary/10" :
      done ? "border-white/8 bg-white/[0.02]" : "border-white/5 bg-white/[0.015] opacity-60"
    }`}>
      {/* Completed */}
      {done ? (
        <div className="space-y-1.5">
          {([
            { username: match.player1Username, multi: match.player1Multi, pic: p1?.profilePic, slot: match.player1SlotName, player: 1 as const },
            { username: match.player2Username, multi: match.player2Multi, pic: p2?.profilePic, slot: match.player2SlotName, player: 2 as const },
          ] as const).map(({ username, multi, pic, slot, player }) => {
            if (!username) return null;
            const isWinner = username === match.winnerUsername;
            return (
              <div key={username} className={`rounded-lg px-2 py-1.5 ${isWinner ? "bg-primary/10" : "opacity-40"}`}>
                <div className="flex items-center gap-2">
                  <Avatar username={username} profilePic={pic} size={24} />
                  <span className="text-xs font-semibold truncate flex-1">{username}</span>
                  {multi !== null && multi !== undefined && (
                    <span className={`text-xs font-bold tabular-nums ${isWinner ? "text-primary" : "text-muted-foreground"}`}>
                      {multi.toFixed(2)}x
                    </span>
                  )}
                  {isWinner && <Trophy className="w-3 h-3 text-primary shrink-0" />}
                </div>
                <PlayerSlotName matchId={match.id} player={player} slotName={slot} isAdmin={isAdmin} />
              </div>
            );
          })}
        </div>
      ) : waiting ? (
        /* Waiting for players */
        <div className="space-y-1.5">
          {[match.player1Username, match.player2Username].map((u, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg px-2 py-1 border border-dashed border-white/10">
              <div className="w-6 h-6 rounded-full bg-white/5 shrink-0" />
              <span className="text-xs text-muted-foreground/50">{u ?? "TBD"}</span>
            </div>
          ))}
        </div>
      ) : (
        /* Active — can enter results */
        <MatchResultForm match={match} players={players} isAdmin={isAdmin} onSubmit={onSubmit} busy={busy} />
      )}
    </div>
  );
}

// ── Bracket View ──────────────────────────────────────────────────────────────
function BracketView({
  tournament, players, matches, isAdmin, onSubmit, busy,
}: {
  tournament: Tournament;
  players: TournamentPlayer[];
  matches: TournamentMatch[];
  isAdmin: boolean;
  onSubmit: (matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) => void;
  busy: boolean;
}) {
  const totalRounds = Math.log2(tournament.bracketSize);
  const rounds: TournamentMatch[][] = [];
  for (let r = 1; r <= totalRounds; r++) {
    rounds.push(matches.filter((m) => m.round === r).sort((a, b) => a.matchIndex - b.matchIndex));
  }

  const roundLabel = (idx: number) => {
    if (idx === totalRounds - 1) return "Final";
    if (idx === totalRounds - 2) return "Semi-Final";
    if (idx === totalRounds - 3) return "Quarter-Final";
    return `Round ${idx + 1}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-3 overflow-x-auto pb-3">
        {rounds.map((roundMatches, roundIdx) => (
          <div key={roundIdx} className="shrink-0 flex flex-col" style={{ width: roundMatches.length === 1 ? 280 : 256 }}>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60 text-center mb-3 pb-2 border-b border-white/5">
              {roundLabel(roundIdx)}
            </div>
            <div className="flex flex-col gap-2 flex-1 justify-around">
              {roundMatches.map((match) => {
                const isActive = !!match.player1Username && !!match.player2Username && !match.winnerUsername;
                return (
                  <div key={match.id} className="flex items-center gap-1">
                    <MatchCard match={match} players={players} isActive={isActive} isAdmin={isAdmin} onSubmit={onSubmit} busy={busy} />
                    {roundIdx < rounds.length - 1 && (
                      <ChevronRight className="w-4 h-4 text-white/20 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Tournament() {
  const { user } = useAuth();
  const isAdmin = user ? ADMIN_USERNAMES.includes(user.username.toLowerCase()) : false;

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<TournamentPlayer[]>([]);
  const [matches, setMatches] = useState<TournamentMatch[]>([]);
  const [busy, setBusy] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [selectedSize, setSelectedSize] = useState(4);
  const [error, setError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    const res = await fetch("/api/tournament/current");
    if (!res.ok) return;
    const data = await res.json() as { tournament: Tournament | null; players: TournamentPlayer[]; matches: TournamentMatch[] };
    setTournament(data.tournament);
    setPlayers(data.players);
    setMatches(data.matches);
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 3000);
    return () => clearInterval(id);
  }, [fetchState]);

  async function api(path: string, body?: object) {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/tournament/${path}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) { setError(data.error ?? "Error"); return false; }
      await fetchState();
      return true;
    } catch {
      setError("Network error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createTournament() { await api("create", { bracketSize: selectedSize }); }
  async function addPlayer() {
    if (!usernameInput.trim()) return;
    const ok = await api("player/add", { username: usernameInput.trim() });
    if (ok) setUsernameInput("");
  }
  async function removePlayer(username: string) { await api("player/remove", { username }); }
  async function randomize() { await api("randomize"); }
  async function startTournament() { await api("start"); }
  async function resetTournament() {
    if (!confirm("Reset the tournament? This cannot be undone.")) return;
    await api("reset");
  }
  async function submitResult(matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) {
    await api(`match/${matchId}/result`, { player1Cost: p1Cost, player1Win: p1Win, player2Cost: p2Cost, player2Win: p2Win });
  }

  const inSetup = tournament?.status === "setup";
  const inActive = tournament?.status === "active";
  const completed = tournament?.status === "completed";
  const isFull = tournament ? players.length >= tournament.bracketSize : false;
  const canStart = inSetup && isFull;

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Swords className="w-6 h-6 text-primary" /> Slot Tournament
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Head-to-head bracket — highest slot multiplier advances
          </p>
        </div>

        {/* Reset only (tournament in progress) */}
        {!completed && isAdmin && tournament && (
          <button onClick={resetTournament} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-medium transition-colors disabled:opacity-40">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* ── No tournament yet ── */}
        {!tournament && (
          <motion.div key="create" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="rounded-2xl border border-white/8 bg-white/[0.03] p-8 space-y-6 max-w-sm mx-auto text-center">
            <div>
              <Swords className="w-10 h-10 text-primary/60 mx-auto mb-3" />
              <h2 className="text-lg font-semibold">Start a Tournament</h2>
              <p className="text-sm text-muted-foreground mt-1">Choose bracket size and set up your players</p>
            </div>
            {isAdmin && (
              <>
                <div className="flex gap-2 justify-center">
                  {[4, 8, 16].map((s) => (
                    <button key={s} onClick={() => setSelectedSize(s)}
                      className={`px-5 py-2 rounded-lg text-sm font-semibold border transition-all ${
                        selectedSize === s ? "bg-primary border-primary text-black" : "border-white/15 text-muted-foreground hover:border-white/30"
                      }`}>
                      {s}
                    </button>
                  ))}
                </div>
                <button onClick={createTournament} disabled={busy}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2.5 text-sm font-semibold transition-colors">
                  <Play className="w-4 h-4" /> Create {selectedSize}-Player Bracket
                </button>
              </>
            )}
            {!isAdmin && <p className="text-muted-foreground/50 text-sm">No tournament active right now.</p>}
          </motion.div>
        )}

        {/* ── Setup phase ── */}
        {inSetup && (
          <motion.div key="setup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="grid md:grid-cols-2 gap-6">
            {/* Player roster */}
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Players
                </h2>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  isFull ? "bg-primary/20 text-primary" : "bg-white/5 text-muted-foreground"
                }`}>
                  {players.length}/{tournament!.bracketSize}
                </span>
              </div>

              <div className="space-y-1.5 min-h-[120px]">
                <AnimatePresence>
                  {players.map((p) => (
                    <motion.div key={p.id}
                      initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                      className="flex items-center gap-2.5 rounded-xl bg-white/3 border border-white/6 px-3 py-2">
                      <span className="text-[10px] font-bold text-primary/60 w-4 shrink-0">{p.seed}</span>
                      <Avatar username={p.username} profilePic={p.profilePic} size={28} />
                      <span className="text-sm font-medium flex-1 truncate">{p.username}</span>
                      {isAdmin && (
                        <button onClick={() => removePlayer(p.username)} disabled={busy}
                          className="text-muted-foreground/40 hover:text-red-400 transition-colors disabled:opacity-30">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
                {players.length === 0 && (
                  <p className="text-muted-foreground/40 text-sm text-center py-4">No players added yet</p>
                )}
              </div>

              {isAdmin && !isFull && (
                <div className="flex gap-2">
                  <input
                    type="text" value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addPlayer()}
                    placeholder="Enter username…"
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/40"
                  />
                  <button onClick={addPlayer} disabled={busy || !usernameInput.trim()}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 text-sm font-semibold transition-colors">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Bracket preview + actions */}
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Bracket Preview
              </h2>

              {/* Bracket size display */}
              <div className="rounded-xl border border-white/6 bg-white/[0.02] p-3 space-y-1.5">
                {Array.from({ length: tournament!.bracketSize }, (_, i) => {
                  const player = players.find((p) => p.seed === i + 1);
                  return (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <span className="text-[10px] text-primary/50 font-bold w-4">{i + 1}</span>
                      {player ? (
                        <>
                          <Avatar username={player.username} profilePic={player.profilePic} size={20} />
                          <span className="text-foreground/80 font-medium">{player.username}</span>
                        </>
                      ) : (
                        <span className="text-muted-foreground/30 text-xs">Empty slot</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <button onClick={randomize} disabled={busy || players.length < 2}
                    className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 hover:border-white/30 hover:bg-white/5 disabled:opacity-40 py-2 text-sm font-medium transition-colors">
                    <Shuffle className="w-4 h-4" /> Randomize Seeds
                  </button>
                  <button onClick={startTournament} disabled={busy || !canStart}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2.5 text-sm font-semibold transition-colors">
                    <Play className="w-4 h-4" />
                    {canStart ? "Start Tournament" : `Need ${tournament!.bracketSize - players.length} more player${tournament!.bracketSize - players.length !== 1 ? "s" : ""}`}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ── Active bracket ── */}
        {inActive && (
          <motion.div key="bracket" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center gap-3 mb-5">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 animate-pulse">
                ● Live
              </span>
              <span className="text-xs text-muted-foreground">
                {tournament!.bracketSize}-player bracket — {Math.log2(tournament!.bracketSize)} rounds
              </span>
            </div>
            <BracketView
              tournament={tournament!} players={players} matches={matches}
              isAdmin={isAdmin}
              onSubmit={submitResult}
              busy={busy}
            />
          </motion.div>
        )}

        {/* ── Winner screen ── */}
        {completed && (() => {
          const finalMatch = matches.find((m) => m.round === Math.log2(tournament!.bracketSize));
          const champion = finalMatch?.winnerUsername ?? null;
          const champPlayer = champion ? players.find((p) => p.username.toLowerCase() === champion.toLowerCase()) : null;
          return (
            <motion.div key="winner" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="space-y-8">
              {/* Champion card */}
              <div className="relative rounded-3xl border border-primary/30 bg-gradient-to-b from-primary/10 to-primary/5 p-10 text-center overflow-hidden">
                {/* Glow */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-64 rounded-full bg-primary/10 blur-3xl" />
                </div>
                <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
                  className="relative z-10 space-y-5">
                  <Trophy className="w-14 h-14 text-primary mx-auto drop-shadow-[0_0_20px_rgba(var(--primary-rgb),0.6)]" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-primary/60 font-bold mb-4">Tournament Champion</p>
                    <div className="flex items-center justify-center gap-4">
                      <Avatar username={champion ?? ""} profilePic={champPlayer?.profilePic} size={72} />
                      <span className="text-4xl font-extrabold text-foreground tracking-tight">{champion}</span>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Actions */}
              {isAdmin && (
                <div className="flex justify-center">
                  <button onClick={resetTournament} disabled={busy}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary hover:bg-primary/80 disabled:opacity-40 text-sm font-semibold transition-colors">
                    <Plus className="w-4 h-4" /> Create New Tournament
                  </button>
                </div>
              )}

              {/* Bracket recap */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/50 mb-4">Full Bracket</p>
                <BracketView
                  tournament={tournament!} players={players} matches={matches}
                  isAdmin={isAdmin}
                  onSubmit={async () => {}}
                  busy={busy}
                />
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
