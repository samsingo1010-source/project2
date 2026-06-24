import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shuffle, Plus, Trash2, Trophy, Play, RotateCcw, Swords, Gamepad2, Pencil, ChevronDown } from "lucide-react";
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

// ── Per-player Slot Name ──────────────────────────────────────────────────────
function PlayerSlotName({ matchId, player, slotName, isAdmin }: {
  matchId: number; player: 1 | 2; slotName?: string | null; isAdmin: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(slotName ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => { setValue(slotName ?? ""); }, [slotName]);

  async function save() {
    setSaving(true);
    await fetch(`/api/tournament/match/${matchId}/slot-name`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player, slotName: value }),
    });
    setSaving(false);
    setEditing(false);
  }

  if (!isAdmin && !slotName) return null;

  if (isAdmin && editing) {
    return (
      <div className="flex items-center gap-1 mt-1">
        <input autoFocus value={value} onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(false); }}
          placeholder="Slot name…"
          className="flex-1 bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-foreground placeholder:text-muted-foreground/30 outline-none focus:border-primary/40 min-w-0" />
        <button onClick={save} disabled={saving} className="text-[10px] px-1 py-0.5 rounded bg-primary/20 text-primary font-medium disabled:opacity-40">{saving ? "…" : "✓"}</button>
        <button onClick={() => setEditing(false)} className="text-[10px] px-1 py-0.5 rounded bg-white/5 text-muted-foreground">✕</button>
      </div>
    );
  }

  return (
    <button onClick={isAdmin ? () => setEditing(true) : undefined}
      className={`flex items-center gap-1 mt-1 w-full text-left group ${isAdmin ? "cursor-pointer" : "cursor-default"}`}>
      <Gamepad2 className="w-2.5 h-2.5 text-muted-foreground/30 shrink-0" />
      <span className="text-[11px] text-muted-foreground/40 truncate italic leading-none">
        {slotName || <span className="opacity-40">add slot…</span>}
      </span>
      {isAdmin && <Pencil className="w-2 h-2 text-muted-foreground/20 opacity-0 group-hover:opacity-100 ml-auto shrink-0 transition-opacity" />}
    </button>
  );
}

// ── Match Result Form (standalone panel) ──────────────────────────────────────
function MatchResultForm({ match, players, isAdmin, onSubmit, busy, onClose }: {
  match: TournamentMatch; players: TournamentPlayer[]; isAdmin: boolean;
  onSubmit: (matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) => void;
  busy: boolean; onClose: () => void;
}) {
  const [p1Cost, setP1Cost] = useState("");
  const [p1Win, setP1Win] = useState("");
  const [p2Cost, setP2Cost] = useState("");
  const [p2Win, setP2Win] = useState("");

  const p1Multi = p1Cost && p1Win && Number(p1Cost) > 0 ? (Number(p1Win) / Number(p1Cost)) : null;
  const p2Multi = p2Cost && p2Win && Number(p2Cost) > 0 ? (Number(p2Win) / Number(p2Cost)) : null;
  const ready = p1Multi !== null && p2Multi !== null;
  const p1Leads = p1Multi !== null && p2Multi !== null && p1Multi >= p2Multi;

  const playerMap = new Map(players.map((p) => [p.username?.toLowerCase(), p]));
  const p1 = match.player1Username ? playerMap.get(match.player1Username.toLowerCase()) : null;
  const p2 = match.player2Username ? playerMap.get(match.player2Username.toLowerCase()) : null;

  function handleSubmit() {
    if (!ready) return;
    onSubmit(match.id, Number(p1Cost), Number(p1Win), Number(p2Cost), Number(p2Win));
    onClose();
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
      className="mt-4 rounded-xl border border-primary/20 bg-white/[0.03] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/6 bg-primary/5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground/80">
            {match.player1Username} <span className="text-muted-foreground/40 mx-1">vs</span> {match.player2Username}
          </span>
        </div>
        <button onClick={onClose} className="text-muted-foreground/40 hover:text-muted-foreground text-xs transition-colors">✕</button>
      </div>

      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {/* Player 1 */}
          <div className={`rounded-lg p-3 border transition-colors ${p1Leads && ready ? "border-primary/40 bg-primary/5" : "border-white/8 bg-white/[0.02]"}`}>
            <div className="flex items-center gap-2 mb-2">
              <Avatar username={match.player1Username!} profilePic={p1?.profilePic} size={24} />
              <span className="text-xs font-semibold truncate text-foreground">{match.player1Username}</span>
              {p1Leads && ready && <Trophy className="w-3 h-3 text-primary ml-auto shrink-0" />}
            </div>
            <div className="space-y-1.5">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground/50 pointer-events-none select-none">$</span>
                <input type="number" min="0.01" step="0.01" value={p1Cost} onChange={(e) => setP1Cost(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-5 pr-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary/50" placeholder="Cost" />
              </div>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground/50 pointer-events-none select-none">$</span>
                <input type="number" min="0" step="0.01" value={p1Win} onChange={(e) => setP1Win(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-5 pr-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary/50" placeholder="Win" />
              </div>
              <PlayerSlotName matchId={match.id} player={1} slotName={match.player1SlotName} isAdmin={isAdmin} />
            </div>
            {p1Multi !== null && (
              <div className={`mt-2 text-center text-sm font-bold ${p1Leads && ready ? "text-primary" : "text-muted-foreground"}`}>{p1Multi.toFixed(2)}x</div>
            )}
          </div>

          {/* Player 2 */}
          <div className={`rounded-lg p-3 border transition-colors ${!p1Leads && ready ? "border-primary/40 bg-primary/5" : "border-white/8 bg-white/[0.02]"}`}>
            <div className="flex items-center gap-2 mb-2">
              <Avatar username={match.player2Username!} profilePic={p2?.profilePic} size={24} />
              <span className="text-xs font-semibold truncate text-foreground">{match.player2Username}</span>
              {!p1Leads && ready && <Trophy className="w-3 h-3 text-primary ml-auto shrink-0" />}
            </div>
            <div className="space-y-1.5">
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground/50 pointer-events-none select-none">$</span>
                <input type="number" min="0.01" step="0.01" value={p2Cost} onChange={(e) => setP2Cost(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-5 pr-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary/50" placeholder="Cost" />
              </div>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground/50 pointer-events-none select-none">$</span>
                <input type="number" min="0" step="0.01" value={p2Win} onChange={(e) => setP2Win(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg pl-5 pr-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary/50" placeholder="Win" />
              </div>
              <PlayerSlotName matchId={match.id} player={2} slotName={match.player2SlotName} isAdmin={isAdmin} />
            </div>
            {p2Multi !== null && (
              <div className={`mt-2 text-center text-sm font-bold ${!p1Leads && ready ? "text-primary" : "text-muted-foreground"}`}>{p2Multi.toFixed(2)}x</div>
            )}
          </div>
        </div>

        {ready && (
          <p className="text-center text-xs text-muted-foreground">
            Winner: <span className="text-primary font-semibold">{p1Leads ? match.player1Username : match.player2Username}</span>
          </p>
        )}
        <button onClick={handleSubmit} disabled={!ready || busy}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2 text-sm font-semibold transition-colors">
          <Trophy className="w-4 h-4" /> Confirm Winner
        </button>
      </div>
    </motion.div>
  );
}

// ── Bracket Match Card (always compact) ───────────────────────────────────────
function BracketMatchCard({ match, players, isActive, isSelected, isAdmin, onClick }: {
  match: TournamentMatch; players: TournamentPlayer[]; isActive: boolean;
  isSelected: boolean; isAdmin: boolean; onClick: () => void;
}) {
  const playerMap = new Map(players.map((p) => [p.username?.toLowerCase(), p]));
  const p1 = match.player1Username ? playerMap.get(match.player1Username.toLowerCase()) : null;
  const p2 = match.player2Username ? playerMap.get(match.player2Username.toLowerCase()) : null;
  const done = !!match.winnerUsername;
  const waiting = !match.player1Username || !match.player2Username;

  function PlayerRow({ username, seed, multi, profilePic, isWinner, slotName, player }: {
    username: string | null; seed?: number; multi: number | null; profilePic?: string | null;
    isWinner: boolean; slotName?: string | null; player: 1 | 2;
  }) {
    return (
      <div className={`flex items-center gap-2 px-2.5 py-2 ${isWinner && done ? "bg-primary/10" : ""} ${done && !isWinner ? "opacity-40" : ""}`}>
        {seed != null
          ? <span className="text-[10px] text-primary/50 font-bold w-3.5 shrink-0 tabular-nums">{seed}</span>
          : <span className="w-3.5 shrink-0" />
        }
        {username
          ? <Avatar username={username} profilePic={profilePic} size={20} />
          : <div className="w-5 h-5 rounded-full bg-white/5 border border-dashed border-white/15 shrink-0" />
        }
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className={`text-[12px] font-medium truncate ${username ? "text-foreground/90" : "text-muted-foreground/30 italic"}`}>
              {username ?? "TBD"}
            </span>
            {multi !== null && (
              <span className={`text-[11px] font-bold tabular-nums ml-auto shrink-0 ${isWinner ? "text-primary" : "text-muted-foreground/40"}`}>
                {multi.toFixed(2)}x
              </span>
            )}
            {isWinner && done && <Trophy className="w-2.5 h-2.5 text-primary shrink-0" />}
          </div>
          {username && slotName && (
            <div className="flex items-center gap-1 mt-0.5">
              <Gamepad2 className="w-2.5 h-2.5 text-muted-foreground/30 shrink-0" />
              <span className="text-[10px] text-muted-foreground/40 truncate italic">{slotName}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={isActive && isAdmin ? onClick : undefined}
      className={`rounded-lg border overflow-hidden transition-all text-sm ${
        isSelected ? "border-primary/60 bg-[#111] shadow-md shadow-primary/15 ring-1 ring-primary/20" :
        isActive && !done ? "border-primary/30 bg-[#111] shadow-sm shadow-primary/10 cursor-pointer hover:border-primary/50" :
        done ? "border-white/10 bg-[#0e0e0e]" :
        waiting ? "border-white/5 bg-[#0a0a0a] opacity-50" : "border-white/8 bg-[#0e0e0e]"
      }`}>
      <PlayerRow username={match.player1Username} seed={p1?.seed} multi={done ? match.player1Multi : null}
        profilePic={p1?.profilePic} isWinner={match.winnerUsername === match.player1Username}
        slotName={match.player1SlotName} player={1} />
      <div className="h-px bg-white/[0.06]" />
      <PlayerRow username={match.player2Username} seed={p2?.seed} multi={done ? match.player2Multi : null}
        profilePic={p2?.profilePic} isWinner={match.winnerUsername === match.player2Username}
        slotName={match.player2SlotName} player={2} />
      {isActive && isAdmin && (
        <div className="flex items-center justify-center gap-1 py-1 border-t border-white/5 bg-primary/5">
          <span className="text-[10px] text-primary/60 font-medium">Enter results</span>
          <ChevronDown className={`w-3 h-3 text-primary/60 transition-transform ${isSelected ? "rotate-180" : ""}`} />
        </div>
      )}
    </div>
  );
}

// ── Bracket Connectors ────────────────────────────────────────────────────────
// Each connector item spans 2 previous-round match slots.
// The arms must land at the CENTER of each of those slots (1/4 and 3/4 of the item height).
// Structure: top-half = [spacer(1/2) + border-t arm(1/2)], bottom-half = [border-b arm(1/2) + spacer(1/2)]
// This places the top arm at 1/4 and bottom arm at 3/4 of the item height. ✓
function RoundConnectors({ count }: { count: number }) {
  const c = "rgba(255,255,255,0.1)";
  return (
    <div className="flex flex-col shrink-0 self-stretch" style={{ width: 24 }}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex-1 flex flex-col">
          {/* Top half — arm at midpoint of top half = 1/4 of item */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1" />
            <div className="flex-1 border-t border-r" style={{ borderColor: c }} />
          </div>
          {/* Bottom half — arm at midpoint of bottom half = 3/4 of item */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 border-b border-r" style={{ borderColor: c }} />
            <div className="flex-1" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Bracket View ──────────────────────────────────────────────────────────────
function BracketView({ tournament, players, matches, isAdmin, onSubmit, busy }: {
  tournament: Tournament; players: TournamentPlayer[]; matches: TournamentMatch[];
  isAdmin: boolean;
  onSubmit: (matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) => void;
  busy: boolean;
}) {
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);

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

  const selectedMatch = selectedMatchId != null ? matches.find((m) => m.id === selectedMatchId) : null;

  const CARD_W = 280;
  const CONN_W = 24;

  return (
    <div>
      <div className="overflow-x-auto pb-2">
        <div className="w-fit mx-auto">
        {/* Round labels */}
        <div className="flex mb-3">
          {rounds.map((_, roundIdx) => (
            <div key={roundIdx} style={{ width: CARD_W, flex: "none", marginRight: roundIdx < rounds.length - 1 ? CONN_W : 0 }}
              className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/40">
              {roundLabel(roundIdx)}
            </div>
          ))}
        </div>
        {/* Bracket rows — each round column has EQUAL height slots, no justify-around on content */}
        <div className="flex" style={{ alignItems: "stretch" }}>
          {rounds.map((roundMatches, roundIdx) => {
            // slotCount = matches in this round (bracketSize / 2^(roundIdx+1))
            const slotCount = tournament.bracketSize / Math.pow(2, roundIdx + 1);
            return (
              <div key={roundIdx} className="flex" style={{ alignItems: "stretch" }}>
                {/* Round column: each match in a flex-1 slot to keep heights equal */}
                <div className="flex flex-col shrink-0" style={{ width: CARD_W }}>
                  {Array.from({ length: slotCount }).map((_, slotIdx) => {
                    const match = roundMatches[slotIdx];
                    if (!match) return <div key={slotIdx} className="flex-1" />;
                    const isActive = !!match.player1Username && !!match.player2Username && !match.winnerUsername;
                    const isSelected = selectedMatchId === match.id;
                    return (
                      <div key={match.id} className="flex-1 flex items-center py-1">
                        <div className="w-full">
                          <BracketMatchCard
                            match={match} players={players}
                            isActive={isActive} isSelected={isSelected}
                            isAdmin={isAdmin}
                            onClick={() => setSelectedMatchId(isSelected ? null : match.id)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {roundIdx < rounds.length - 1 && (
                  <RoundConnectors count={rounds[roundIdx + 1].length} />
                )}
              </div>
            );
          })}
        </div>
        </div>{/* end w-fit mx-auto */}
      </div>

      {/* Result form panel — outside the bracket, always below */}
      <AnimatePresence>
        {selectedMatch && (
          <MatchResultForm
            key={selectedMatch.id}
            match={selectedMatch}
            players={players}
            isAdmin={isAdmin}
            onSubmit={onSubmit}
            busy={busy}
            onClose={() => setSelectedMatchId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Winner Profile Card ───────────────────────────────────────────────────────
function WinnerCard({ players, matches, bracketSize, onCreateNew, busy }: {
  players: TournamentPlayer[]; matches: TournamentMatch[]; bracketSize: number;
  onCreateNew: () => void; busy: boolean;
}) {
  const totalRounds = Math.log2(bracketSize);
  const finalMatch = matches.find((m) => m.round === totalRounds);
  const champion = finalMatch?.winnerUsername ?? null;
  const champPlayer = champion ? players.find((p) => p.username.toLowerCase() === champion.toLowerCase()) : null;

  if (!champion) return null;

  return (
    <motion.div key="winner" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
      className="max-w-md mx-auto space-y-4">
      {/* Profile frame */}
      <div className="relative rounded-3xl border border-primary/25 bg-gradient-to-b from-primary/8 via-white/[0.02] to-transparent overflow-hidden">
        {/* Glow blob */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-40 bg-primary/15 blur-3xl rounded-full pointer-events-none" />

        <div className="relative z-10 p-8 flex flex-col items-center gap-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-primary/50 font-bold">Tournament Champion</p>

          {/* Avatar ring */}
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl scale-110" />
            <div className="relative rounded-full ring-2 ring-primary/40 ring-offset-2 ring-offset-background">
              <Avatar username={champion} profilePic={champPlayer?.profilePic} size={96} />
            </div>
          </div>

          <div className="text-center space-y-1">
            <p className="text-3xl font-extrabold tracking-tight text-foreground">{champion}</p>
            {champPlayer && <p className="text-sm text-muted-foreground/50">Seed #{champPlayer.seed}</p>}
          </div>

          {/* Final match result */}
          {finalMatch?.player1Multi != null && finalMatch?.player2Multi != null && (
            <div className="flex items-center gap-3 mt-1">
              {[
                { name: finalMatch.player1Username, multi: finalMatch.player1Multi, won: finalMatch.winnerUsername === finalMatch.player1Username },
                { name: finalMatch.player2Username, multi: finalMatch.player2Multi, won: finalMatch.winnerUsername === finalMatch.player2Username },
              ].map((p) => (
                <div key={p.name} className={`flex items-center gap-1.5 px-3 py-1 rounded-lg ${p.won ? "bg-primary/15 border border-primary/30" : "bg-white/[0.03] border border-white/8 opacity-50"}`}>
                  <span className="text-xs font-medium text-foreground/80">{p.name}</span>
                  <span className={`text-xs font-bold tabular-nums ${p.won ? "text-primary" : "text-muted-foreground"}`}>{p.multi.toFixed(2)}x</span>
                  {p.won && <Trophy className="w-3 h-3 text-primary" />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create new button */}
      <button onClick={onCreateNew} disabled={busy}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/80 disabled:opacity-40 py-3 text-sm font-semibold transition-colors">
        <Plus className="w-4 h-4" /> Create New Tournament
      </button>
    </motion.div>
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
  async function createNew() { await api("reset"); }

  async function submitResult(matchId: number, p1Cost: number, p1Win: number, p2Cost: number, p2Win: number) {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/tournament/match/${matchId}/result`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player1Cost: p1Cost, player1Win: p1Win, player2Cost: p2Cost, player2Win: p2Win }),
      });
      const data = await res.json() as { winner?: string; error?: string };
      if (!res.ok) { setError(data.error ?? "Error"); return; }
      await fetchState();
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  const inSetup = tournament?.status === "setup";
  const inActive = tournament?.status === "active";
  const completed = tournament?.status === "completed";
  const isFull = tournament ? players.length >= tournament.bracketSize : false;
  const canStart = inSetup && isFull;

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Swords className="w-6 h-6 text-primary" /> Slot Tournament
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Head-to-head bracket — highest slot multiplier advances
          </p>
        </div>
        {isAdmin && tournament && !completed && (
          <button onClick={resetTournament} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-medium transition-colors disabled:opacity-40">
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>
      )}

      <AnimatePresence mode="wait">
        {/* ── No tournament ── */}
        {!tournament && (
          <motion.div key="create" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="max-w-sm mx-auto rounded-2xl border border-white/8 bg-white/[0.03] p-8 space-y-6 text-center">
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
            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Players</h2>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isFull ? "bg-primary/20 text-primary" : "bg-white/5 text-muted-foreground"}`}>
                  {players.length}/{tournament!.bracketSize}
                </span>
              </div>
              <div className="space-y-1.5 min-h-[120px]">
                <AnimatePresence>
                  {players.map((p) => (
                    <motion.div key={p.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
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
                {players.length === 0 && <p className="text-muted-foreground/40 text-sm text-center py-4">No players added yet</p>}
              </div>
              {isAdmin && !isFull && (
                <div className="flex gap-2">
                  <input type="text" value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && addPlayer()} placeholder="Enter username…"
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/40" />
                  <button onClick={addPlayer} disabled={busy || !usernameInput.trim()}
                    className="flex items-center gap-1 px-3 py-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 text-sm font-semibold transition-colors">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-5 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Bracket Preview</h2>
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
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-400 animate-pulse">● Live</span>
              <span className="text-xs text-muted-foreground">
                {tournament!.bracketSize}-player bracket — {Math.log2(tournament!.bracketSize)} rounds
              </span>
            </div>
            <BracketView tournament={tournament!} players={players} matches={matches}
              isAdmin={isAdmin} onSubmit={submitResult} busy={busy} />
          </motion.div>
        )}

        {/* ── Completed — winner profile card ── */}
        {completed && (
          <motion.div key="completed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="space-y-10">
            <WinnerCard
              players={players} matches={matches}
              bracketSize={tournament!.bracketSize}
              onCreateNew={createNew} busy={busy}
            />
            {/* Full bracket recap */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/40 mb-4">Full Bracket</p>
              <BracketView tournament={tournament!} players={players} matches={matches}
                isAdmin={false} onSubmit={async () => {}} busy={false} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
