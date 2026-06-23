import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Gift, Shuffle, Trash2, Trophy, Users, Radio } from "lucide-react";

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
  createdAt: string;
}

function Avatar({ username, profilePic, size = 40 }: { username: string; profilePic: string | null; size?: number }) {
  const [err, setErr] = useState(false);
  const hue = [...username].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  if (profilePic && !err) {
    return (
      <img
        src={profilePic}
        alt={username}
        width={size}
        height={size}
        className="rounded-full object-cover border-2 border-white/20 shrink-0"
        style={{ width: size, height: size }}
        onError={() => setErr(true)}
      />
    );
  }
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold border-2 border-white/20 shrink-0"
      style={{ width: size, height: size, background: `hsl(${hue},65%,40%)`, fontSize: size * 0.36 }}
    >
      {username.slice(0, 2).toUpperCase()}
    </div>
  );
}

// Pads the entries array so the reel always has enough items to animate
function buildReel(entries: GiveawayEntry[]): GiveawayEntry[] {
  if (entries.length === 0) return [];
  const MIN = 11;
  if (entries.length >= MIN) return entries;
  return Array.from({ length: MIN }, (_, i) => entries[i % entries.length]);
}

function SlotMachine({
  entries,
  winner,
  rolling,
}: {
  entries: GiveawayEntry[];
  winner: GiveawayEntry | null;
  rolling: boolean;
}) {
  const reel = buildReel(entries);
  const animRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const [displayIdx, setDisplayIdx] = useState(0);
  const DURATION = 4000;
  const VISIBLE = 7;
  const center = Math.floor(VISIBLE / 2);

  useEffect(() => {
    if (!rolling || reel.length === 0) return;
    startRef.current = performance.now();
    lastTickRef.current = 0;

    const spin = (now: number) => {
      const elapsed = now - startRef.current;
      const progress = Math.min(elapsed / DURATION, 1);
      // Ease-in-out: fast start, gradual deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      // Interval between steps in ms (starts ~30ms, slows to ~400ms)
      const interval = 30 + eased * 370;

      if (now - lastTickRef.current >= interval) {
        lastTickRef.current = now;
        setDisplayIdx((i) => (i + 1) % reel.length);
      }
      if (progress < 1) {
        animRef.current = requestAnimationFrame(spin);
      }
    };

    animRef.current = requestAnimationFrame(spin);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [rolling]);

  // Snap to winner when done
  useEffect(() => {
    if (winner && !rolling && reel.length > 0) {
      const idx = reel.findIndex((e) => e.username === winner.username);
      if (idx >= 0) setDisplayIdx(idx);
    }
  }, [winner, rolling]);

  const indices = Array.from({ length: VISIBLE }, (_, i) => {
    const offset = i - center;
    return ((displayIdx + offset) % reel.length + reel.length) % reel.length;
  });

  return (
    <div className="relative flex items-center justify-center gap-2.5 py-6 overflow-hidden select-none">
      {/* Edge fades */}
      <div className="absolute inset-y-0 left-0 w-20 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to right, rgb(8,8,20), transparent)" }} />
      <div className="absolute inset-y-0 right-0 w-20 z-10 pointer-events-none"
        style={{ background: "linear-gradient(to left, rgb(8,8,20), transparent)" }} />
      {/* Center line */}
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[90px] z-0 rounded-xl border border-primary/30 bg-primary/5" />

      {indices.map((ri, pos) => {
        const entry = reel[ri];
        const dist = Math.abs(pos - center);
        const isCenter = dist === 0;
        const scale = isCenter ? 1.25 : Math.max(0.55, 1 - dist * 0.18);
        const opacity = isCenter ? 1 : Math.max(0.2, 1 - dist * 0.28);
        return (
          <motion.div
            key={`${ri}-${pos}`}
            animate={{ scale, opacity }}
            transition={{ duration: 0.06 }}
            className="shrink-0 flex flex-col items-center gap-1 z-10"
          >
            <div className={`rounded-full transition-all duration-100 ${
              isCenter && !rolling && winner
                ? "ring-4 ring-yellow-400 shadow-[0_0_24px_6px_rgba(250,204,21,0.55)]"
                : isCenter
                ? "ring-2 ring-primary/70"
                : ""
            }`}>
              <Avatar username={entry.username} profilePic={entry.profilePic} size={isCenter ? 68 : 44} />
            </div>
            {isCenter && (
              <span className="text-[11px] font-semibold max-w-[76px] text-center truncate text-foreground/80 leading-tight">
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
  const [savedKeyword, setSavedKeyword] = useState("");
  const [giveaway, setGiveaway] = useState<Giveaway | null>(null);
  const [entries, setEntries] = useState<GiveawayEntry[]>([]);
  const [rolling, setRolling] = useState(false);
  const [winner, setWinner] = useState<GiveawayEntry | null>(null);
  const [showWinner, setShowWinner] = useState(false);
  const [winners, setWinners] = useState<Giveaway[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchCurrent = useCallback(async () => {
    try {
      const res = await fetch("/api/giveaway/current");
      if (res.ok) {
        const data = (await res.json()) as { giveaway: Giveaway | null; entries: GiveawayEntry[] };
        setGiveaway(data.giveaway);
        setEntries(data.entries);
        if (data.giveaway?.keyword && data.giveaway.status === "active") {
          setSavedKeyword(data.giveaway.keyword);
          setKeyword((k) => (k === "" ? data.giveaway!.keyword : k));
        }
      }
    } catch { /* silent */ }
  }, []);

  const fetchWinners = useCallback(async () => {
    try {
      const res = await fetch("/api/giveaway/winners");
      if (res.ok) {
        const data = (await res.json()) as { winners: Giveaway[] };
        setWinners(data.winners);
      }
    } catch { /* silent */ }
  }, []);

  // Initial load
  useEffect(() => {
    fetchCurrent();
    fetchWinners();
  }, []);

  // Poll entries while active
  useEffect(() => {
    if (!giveaway || giveaway.status === "complete" || rolling) return;
    const id = setInterval(fetchCurrent, 2000);
    return () => clearInterval(id);
  }, [giveaway?.status, rolling]);

  // Debounce keyword → auto-start
  const applyKeyword = useCallback(async (kw: string) => {
    if (!kw.trim() || kw.trim().toLowerCase() === savedKeyword) return;
    setBusy(true);
    try {
      const res = await fetch("/api/giveaway/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: kw.trim() }),
      });
      if (res.ok) {
        setSavedKeyword(kw.trim().toLowerCase());
        setWinner(null);
        setShowWinner(false);
        await fetchCurrent();
        await fetchWinners();
      }
    } finally { setBusy(false); }
  }, [savedKeyword, fetchCurrent, fetchWinners]);

  const handleKeywordChange = (val: string) => {
    setKeyword(val);
    // Clear winner display immediately on edit
    setWinner(null);
    setShowWinner(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => applyKeyword(val), 700);
  };

  const handleRoll = async () => {
    if (entries.length === 0) { setError("No entries yet"); return; }
    if (!giveaway) return;
    setBusy(true); setError(null); setRolling(true); setShowWinner(false);
    try {
      const res = await fetch("/api/giveaway/roll", { method: "POST" });
      if (!res.ok) {
        const d = (await res.json()) as { error: string };
        setError(d.error);
        setRolling(false);
        return;
      }
      const data = (await res.json()) as { winner: GiveawayEntry; entries: GiveawayEntry[] };
      setEntries(data.entries);
      await new Promise((r) => setTimeout(r, 4300));
      setWinner(data.winner);
      setRolling(false);
      await new Promise((r) => setTimeout(r, 350));
      setShowWinner(true);
      await fetchWinners();
    } finally { setBusy(false); }
  };

  const handleClear = async () => {
    if (!confirm("Clear all giveaway history?")) return;
    setBusy(true);
    try {
      await fetch("/api/giveaway/clear", { method: "DELETE" });
      setGiveaway(null); setEntries([]); setWinner(null); setShowWinner(false);
      setKeyword(""); setSavedKeyword(""); setWinners([]);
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

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-primary/10">
          <Gift className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold leading-tight">Giveaway Bot</h1>
          <p className="text-xs text-muted-foreground">Keyword-based chat giveaways</p>
        </div>
        {error && (
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="ml-auto text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-1">
            {error}
          </motion.span>
        )}
      </div>

      {/* 3-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_260px] gap-4 items-start">

        {/* ── LEFT: Controls ─────────────────────────────────── */}
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5 space-y-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Controls</h2>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">Keyword</label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => handleKeywordChange(e.target.value)}
              placeholder="e.g. !enter"
              disabled={busy && !rolling}
              className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            />
            <div className="flex items-center gap-1.5 text-[11px]">
              {savedKeyword ? (
                <>
                  <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-green-400 animate-pulse" : "bg-muted-foreground"}`} />
                  <span className="text-muted-foreground">
                    {isActive ? "Listening for " : "Keyword: "}
                    <span className="text-foreground font-mono">{savedKeyword}</span>
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground/60">Type a keyword to activate</span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Entries</span>
              <span className="font-bold text-foreground text-sm">{entries.length}</span>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleRoll}
              disabled={busy || rolling || entries.length === 0 || !giveaway}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2.5 text-sm font-semibold transition-colors"
            >
              <Shuffle className="w-4 h-4" />
              {rolling ? "Rolling…" : "Roll Winner"}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleClear}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/3 hover:bg-red-500/15 hover:border-red-500/30 disabled:opacity-40 py-2 text-xs font-semibold text-red-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear All
            </motion.button>
          </div>
        </div>

        {/* ── MIDDLE: Animation + Winners log ────────────────── */}
        <div className="space-y-4">
          {/* Slot machine card */}
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              {rolling ? "Rolling…" : showWinner && winner ? "Winner!" : "Roll Preview"}
            </h2>

            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground/40">
                <Radio className="w-8 h-8" />
                <p className="text-sm">Waiting for entries…</p>
              </div>
            ) : (
              <SlotMachine entries={entries} winner={winner} rolling={rolling} />
            )}

            <AnimatePresence>
              {showWinner && winner && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", bounce: 0.35 }}
                  className="mt-2 flex items-center gap-4 rounded-xl bg-yellow-500/10 border border-yellow-400/25 px-5 py-4"
                >
                  <Avatar username={winner.username} profilePic={winner.profilePic} size={52} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-yellow-400/70">Winner</p>
                    <p className="text-lg font-bold text-yellow-300 truncate">{winner.username}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Picked from {entries.length} {entries.length === 1 ? "entry" : "entries"}
                    </p>
                  </div>
                  <Trophy className="w-7 h-7 text-yellow-400 shrink-0" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Past winners log */}
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Past Winners
            </h2>
            {winners.length === 0 ? (
              <p className="text-center text-muted-foreground/50 text-sm py-4">No winners yet</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {winners.map((w, i) => (
                  <motion.div
                    key={w.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center gap-3 rounded-lg bg-white/3 px-3 py-2"
                  >
                    <span className="text-[10px] font-mono text-muted-foreground/50 w-4 text-right shrink-0">{i + 1}</span>
                    <Avatar username={w.winnerUsername ?? "?"} profilePic={w.winnerProfilePic ?? null} size={28} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{w.winnerUsername}</p>
                      <p className="text-[10px] text-muted-foreground/60 font-mono">{w.keyword}</p>
                    </div>
                    <Trophy className="w-3 h-3 text-yellow-400/60 shrink-0" />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Chat entry feed ──────────────────────────── */}
        <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Chat Entries</h2>
            {isActive && (
              <span className="flex items-center gap-1 text-[10px] font-semibold text-green-400">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> LIVE
              </span>
            )}
          </div>

          {entries.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-sm text-muted-foreground/50">
                {savedKeyword
                  ? `Waiting for "${savedKeyword}" in chat…`
                  : "Set a keyword to start"}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1 flex flex-col-reverse">
              <AnimatePresence initial={false}>
                {[...entries].reverse().map((entry) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 transition-colors ${
                      winner?.username === entry.username
                        ? "bg-yellow-500/15 border border-yellow-400/25"
                        : "bg-white/3 hover:bg-white/6"
                    }`}
                  >
                    <Avatar username={entry.username} profilePic={entry.profilePic} size={28} />
                    <span className="flex-1 text-sm font-medium truncate">{entry.username}</span>
                    {winner?.username === entry.username && (
                      <Trophy className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
