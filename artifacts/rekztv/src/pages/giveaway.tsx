import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Gift, Play, Square, Shuffle, Trash2, Trophy, Users } from "lucide-react";

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

interface GiveawayEntry {
  id: number;
  username: string;
  profilePic: string | null;
  enteredAt: string;
}

interface Giveaway {
  id: number;
  keyword: string;
  status: "active" | "stopped" | "complete";
  winnerUsername: string | null;
  winnerProfilePic: string | null;
}

function Avatar({ username, profilePic, size = 48 }: { username: string; profilePic: string | null; size?: number }) {
  const [err, setErr] = useState(false);
  if (profilePic && !err) {
    return (
      <img
        src={profilePic}
        alt={username}
        width={size}
        height={size}
        className="rounded-full object-cover border-2 border-white/20"
        style={{ width: size, height: size }}
        onError={() => setErr(true)}
      />
    );
  }
  const initials = username.slice(0, 2).toUpperCase();
  const hue = [...username].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold border-2 border-white/20 shrink-0"
      style={{ width: size, height: size, background: `hsl(${hue},65%,40%)`, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
}

function SlotMachine({ entries, winner, rolling }: { entries: GiveawayEntry[]; winner: GiveawayEntry | null; rolling: boolean }) {
  const reelRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const [displayIdx, setDisplayIdx] = useState(0);
  const DURATION = 4000;

  useEffect(() => {
    if (!rolling || entries.length === 0) return;
    startTimeRef.current = performance.now();

    const spin = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / DURATION, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      const speed = Math.max(1, Math.round(30 * (1 - eased)));
      if (elapsed % speed < 16) {
        setDisplayIdx((i) => (i + 1) % entries.length);
      }
      if (progress < 1) {
        animRef.current = requestAnimationFrame(spin);
      }
    };
    animRef.current = requestAnimationFrame(spin);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [rolling, entries]);

  useEffect(() => {
    if (winner && !rolling) {
      const idx = entries.findIndex((e) => e.username === winner.username);
      if (idx >= 0) setDisplayIdx(idx);
    }
  }, [winner, rolling, entries]);

  const visibleCount = Math.min(entries.length, 7);
  const indices = Array.from({ length: visibleCount }, (_, i) => {
    const offset = i - Math.floor(visibleCount / 2);
    return ((displayIdx + offset) % entries.length + entries.length) % entries.length;
  });

  return (
    <div className="relative flex items-center justify-center gap-2 py-4 overflow-hidden">
      <div className="absolute inset-y-0 left-0 w-16 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to right, #0d0d1a, transparent)" }} />
      <div className="absolute inset-y-0 right-0 w-16 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to left, #0d0d1a, transparent)" }} />

      {indices.map((entryIdx, pos) => {
        const entry = entries[entryIdx];
        const isCenter = pos === Math.floor(visibleCount / 2);
        return (
          <motion.div
            key={`${entryIdx}-${pos}`}
            animate={{
              scale: isCenter ? 1.3 : 0.7 + (0.15 * (1 - Math.abs(pos - Math.floor(visibleCount / 2)) / (visibleCount / 2))),
              opacity: isCenter ? 1 : 0.35 + (0.35 * (1 - Math.abs(pos - Math.floor(visibleCount / 2)) / (visibleCount / 2))),
            }}
            transition={{ duration: 0.05 }}
            className="shrink-0 flex flex-col items-center gap-1"
          >
            <div className={`rounded-full p-0.5 ${isCenter && !rolling && winner ? "ring-4 ring-yellow-400 shadow-[0_0_20px_rgba(250,204,21,0.8)]" : isCenter ? "ring-2 ring-primary/60" : ""}`}>
              <Avatar username={entry.username} profilePic={entry.profilePic} size={isCenter ? 72 : 48} />
            </div>
            {isCenter && (
              <span className="text-xs font-semibold truncate max-w-[80px] text-center text-foreground/80">
                {entry.username}
              </span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

export default function GiveawayPage() {
  const { user, isLoading } = useAuth();
  const isAdmin = user ? ADMIN_USERNAMES.includes(user.username.toLowerCase()) : false;

  const [keyword, setKeyword] = useState("");
  const [giveaway, setGiveaway] = useState<Giveaway | null>(null);
  const [entries, setEntries] = useState<GiveawayEntry[]>([]);
  const [rolling, setRolling] = useState(false);
  const [winner, setWinner] = useState<GiveawayEntry | null>(null);
  const [showWinner, setShowWinner] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCurrent = async () => {
    try {
      const res = await fetch("/api/giveaway/current");
      if (res.ok) {
        const data = (await res.json()) as { giveaway: Giveaway | null; entries: GiveawayEntry[] };
        setGiveaway(data.giveaway);
        setEntries(data.entries);
      }
    } catch { /* silent */ }
  };

  useEffect(() => {
    fetchCurrent();
  }, []);

  useEffect(() => {
    if (!giveaway || giveaway.status === "complete") return;
    const interval = setInterval(fetchCurrent, 2000);
    return () => clearInterval(interval);
  }, [giveaway?.status]);

  const handleStart = async () => {
    if (!keyword.trim()) { setError("Enter a keyword first"); return; }
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/giveaway/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword }),
      });
      if (!res.ok) { const d = await res.json() as { error: string }; setError(d.error); return; }
      setWinner(null); setShowWinner(false);
      await fetchCurrent();
    } finally { setBusy(false); }
  };

  const handleStop = async () => {
    setBusy(true); setError(null);
    try {
      await fetch("/api/giveaway/stop", { method: "POST" });
      await fetchCurrent();
    } finally { setBusy(false); }
  };

  const handleRoll = async () => {
    if (entries.length === 0) { setError("No entries yet"); return; }
    setBusy(true); setError(null); setRolling(true); setShowWinner(false);
    try {
      const res = await fetch("/api/giveaway/roll", { method: "POST" });
      if (!res.ok) { const d = await res.json() as { error: string }; setError(d.error); setRolling(false); return; }
      const data = (await res.json()) as { winner: GiveawayEntry; entries: GiveawayEntry[] };
      setEntries(data.entries);
      await new Promise((r) => setTimeout(r, 4200));
      setWinner(data.winner);
      setRolling(false);
      await new Promise((r) => setTimeout(r, 400));
      setShowWinner(true);
      await fetchCurrent();
    } finally { setBusy(false); }
  };

  const handleClear = async () => {
    if (!confirm("Clear all giveaway data?")) return;
    setBusy(true); setError(null);
    try {
      await fetch("/api/giveaway/clear", { method: "DELETE" });
      setGiveaway(null); setEntries([]); setWinner(null); setShowWinner(false); setKeyword("");
    } finally { setBusy(false); }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
        <Gift className="w-14 h-14 text-muted-foreground/40" />
        <h1 className="text-2xl font-bold">Access Restricted</h1>
        <p className="text-muted-foreground">Giveaway controls are for admins only.</p>
      </div>
    );
  }

  const isActive = giveaway?.status === "active";
  const isStopped = giveaway?.status === "stopped";
  const isComplete = giveaway?.status === "complete";

  return (
    <div className="container mx-auto px-4 py-10 max-w-2xl space-y-6">

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <Gift className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Giveaway Bot</h1>
          <p className="text-sm text-muted-foreground">Run keyword-based giveaways from Kick chat</p>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Control card */}
      <div className="rounded-2xl border border-white/8 bg-white/4 backdrop-blur-sm p-6 space-y-5">
        <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Controls</h2>

        <div className="flex gap-3">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !isActive) handleStart(); }}
            placeholder="Enter keyword (e.g. !enter)"
            disabled={isActive || busy}
            className="flex-1 rounded-lg bg-white/5 border border-white/10 px-4 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-40"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          {!isActive ? (
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleStart} disabled={busy}
              className="flex items-center gap-2 rounded-lg bg-green-600 hover:bg-green-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4" /> Start Giveaway
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleStop} disabled={busy}
              className="flex items-center gap-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              <Square className="w-4 h-4" /> Stop Entries
            </motion.button>
          )}

          {(isActive || isStopped) && (
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleRoll} disabled={busy || rolling || entries.length === 0}
              className="flex items-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              <Shuffle className="w-4 h-4" /> Roll Winner
            </motion.button>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            onClick={handleClear} disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-white/5 hover:bg-red-500/20 border border-white/10 disabled:opacity-40 px-4 py-2.5 text-sm font-semibold transition-colors text-red-400"
          >
            <Trash2 className="w-4 h-4" /> Clear
          </motion.button>
        </div>

        {/* Status badge */}
        {giveaway && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Status:</span>
            <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
              isActive ? "bg-green-500/20 text-green-400" :
              isStopped ? "bg-amber-500/20 text-amber-400" :
              "bg-muted/30 text-muted-foreground"
            }`}>
              {isActive ? "● LIVE" : isStopped ? "● STOPPED" : "● COMPLETE"}
            </span>
            {isActive && (
              <span className="text-muted-foreground">
                — keyword: <span className="text-foreground font-mono">{giveaway.keyword}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Slot machine + winner */}
      <AnimatePresence>
        {(rolling || (winner && entries.length > 0)) && (
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="rounded-2xl border border-white/8 bg-white/4 backdrop-blur-sm p-6 space-y-4 text-center overflow-hidden"
          >
            <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {rolling ? "Rolling…" : "Winner!"}
            </p>

            <SlotMachine entries={entries} winner={winner} rolling={rolling} />

            <AnimatePresence>
              {showWinner && winner && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", bounce: 0.4 }}
                  className="flex flex-col items-center gap-3 pt-2"
                >
                  <Trophy className="w-8 h-8 text-yellow-400" />
                  <div className="flex items-center gap-3 rounded-xl bg-yellow-500/10 border border-yellow-400/30 px-6 py-4">
                    <Avatar username={winner.username} profilePic={winner.profilePic} size={56} />
                    <div className="text-left">
                      <p className="text-xs text-yellow-400/70 font-semibold uppercase tracking-wider">Winner</p>
                      <p className="text-xl font-bold text-yellow-300">{winner.username}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Selected from {entries.length} {entries.length === 1 ? "entry" : "entries"}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Entries list */}
      {giveaway && (
        <div className="rounded-2xl border border-white/8 bg-white/4 backdrop-blur-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Entries</h2>
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Users className="w-4 h-4 text-primary" />
              {entries.length}
            </span>
          </div>

          {entries.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-6">
              {isActive
                ? `Waiting for viewers to type "${giveaway.keyword}" in chat…`
                : "No entries were recorded."}
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              <AnimatePresence initial={false}>
                {entries.map((entry) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
                      winner?.username === entry.username
                        ? "bg-yellow-500/15 border border-yellow-400/30"
                        : "bg-white/3 hover:bg-white/6"
                    }`}
                  >
                    <Avatar username={entry.username} profilePic={entry.profilePic} size={32} />
                    <span className="flex-1 text-sm font-medium">{entry.username}</span>
                    {winner?.username === entry.username && (
                      <Trophy className="w-4 h-4 text-yellow-400" />
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
