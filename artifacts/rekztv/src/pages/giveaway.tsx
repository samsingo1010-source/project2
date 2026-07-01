import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { Gift, Shuffle, Trash2, Trophy, Users, Radio, ExternalLink } from "lucide-react";
import { proxyImage } from "@/lib/proxy-image";

const ADMIN_USERNAMES = ["rekztv", "azlo26"];
const MIN_REEL = 15;

interface GiveawayEntry {
  id: number;
  username: string;
  profilePic: string | null;
  enteredAt: string;
  wonAt?: string | null;
}

interface Giveaway {
  id: number;
  keyword: string;
  status: "active" | "stopped" | "complete";
  createdAt: string;
}

interface Winner {
  id: number;
  username: string;
  profilePic: string | null;
  wonAt: string;
  keyword: string;
}

// ── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ username, profilePic, size = 40 }: { username: string; profilePic: string | null; size?: number }) {
  const [err, setErr] = useState(false);
  const hue = [...username].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  const src = proxyImage(profilePic);
  if (src && !err) {
    return (
      <img src={src} alt={username} width={size} height={size}
        className="rounded-full object-cover border-2 border-white/20 shrink-0"
        style={{ width: size, height: size }}
        onError={() => setErr(true)} />
    );
  }
  return (
    <div className="rounded-full flex items-center justify-center text-white font-bold border-2 border-white/20 shrink-0"
      style={{ width: size, height: size, background: `hsl(${hue},60%,38%)`, fontSize: size * 0.36 }}>
      {username.slice(0, 2).toUpperCase()}
    </div>
  );
}

// ── Audio ────────────────────────────────────────────────────────────────────
function useGiveawaySounds() {
  const ctxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
    }
    if (ctxRef.current.state === "suspended") void ctxRef.current.resume();
    return ctxRef.current;
  }, []);

  const playTick = useCallback(() => {
    try {
      const ctx = getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "triangle";
      osc.frequency.value = 520 + Math.random() * 160;
      gain.gain.setValueAtTime(0.13, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.07);
    } catch { /* silent */ }
  }, [getCtx]);

  const playWin = useCallback(() => {
    try {
      const ctx = getCtx();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.13;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.22, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.start(t);
        osc.stop(t + 0.35);
      });
    } catch { /* silent */ }
  }, [getCtx]);

  return { playTick, playWin };
}

// ── Horizontal sliding slot machine (X axis) ──────────────────────────────────
function padReel(entries: GiveawayEntry[]): GiveawayEntry[] {
  if (entries.length === 0) return [];
  const count = Math.max(entries.length, MIN_REEL);
  return Array.from({ length: count }, (_, i) => entries[i % entries.length]);
}

function HorizontalSlot({
  entries,
  pendingWinner,
  rolling,
  onDone,
  duration,
}: {
  entries: GiveawayEntry[];
  pendingWinner: GiveawayEntry | null;
  rolling: boolean;
  onDone: () => void;
  duration: number;
}) {
  const reel = padReel(entries);
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);
  const [containerW, setContainerW] = useState(0);

  // Measure container; recompute on resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setContainerW(e.contentRect.width));
    ro.observe(el);
    setContainerW(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  // Derive layout from container width
  const TARGET_ITEM_W = 88;
  const rawVisible = containerW > 0 ? Math.floor(containerW / TARGET_ITEM_W) : 7;
  const visible = Math.max(3, Math.min(7, rawVisible % 2 === 0 ? rawVisible - 1 : rawVisible));
  const itemW = containerW > 0 ? Math.floor(containerW / visible) : TARGET_ITEM_W;
  const center = Math.floor(visible / 2);
  const avatarSize = Math.min(58, Math.floor(itemW * 0.65));

  // Single smooth ease-out over the full duration.
  // Initial speed is always INITIAL_PX_PER_S; longer durations = more distance, same feel.
  // For ease-out-quart: velocity(0) = 4 * totalDist / duration → totalDist = v0 * dur / 4
  const INITIAL_PX_PER_S = 2400; // px/s at the very start of the spin
  const totalDist = itemW > 0
    ? INITIAL_PX_PER_S * (duration / 1000) / 4
    : 0;

  // Build reel with enough copies to cover the full distance
  const reelWidthPx = reel.length * itemW;
  const copies = itemW > 0 && reel.length > 0
    ? Math.max(4, Math.ceil((totalDist + center * itemW) / reelWidthPx) + 1)
    : 4;
  const fullReel = Array.from({ length: copies }, () => reel).flat();

  useEffect(() => {
    if (!rolling || !pendingWinner || reel.length === 0 || itemW === 0) return;

    const winnerIdx = reel.findIndex((e) => e.username === pendingWinner.username);
    if (winnerIdx < 0) { onDone(); return; }

    // Place winner in the last copy so it lands near totalDist
    const winnerPos = (copies - 1) * reel.length + winnerIdx;
    const targetX = -(winnerPos - center) * itemW;
    const startTime = performance.now();

    if (innerRef.current) innerRef.current.style.transform = `translateX(0px)`;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      // Ease-out-quart: starts fast, gradually decelerates to rest
      const eased = 1 - Math.pow(1 - t, 4);
      const currentX = eased * targetX;

      if (innerRef.current) innerRef.current.style.transform = `translateX(${currentX}px)`;

      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        onDone();
      }
    };

    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [rolling, pendingWinner, itemW]);

  return (
    <div ref={containerRef} className="w-full">
      {reel.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground/40 py-10">
          <Radio className="w-8 h-8" />
          <p className="text-sm">Waiting for entries…</p>
        </div>
      ) : containerW === 0 ? null : (
        <div className="relative overflow-hidden rounded-xl w-full" style={{ height: 108 }}>
          {/* Left fade */}
          <div className="absolute inset-y-0 left-0 z-10 pointer-events-none"
            style={{ width: itemW * 1.2, background: "linear-gradient(to right, hsl(240,25%,6%), transparent)" }} />
          {/* Right fade */}
          <div className="absolute inset-y-0 right-0 z-10 pointer-events-none"
            style={{ width: itemW * 1.2, background: "linear-gradient(to left, hsl(240,25%,6%), transparent)" }} />
          {/* Center spotlight */}
          <div className="absolute inset-y-1 z-10 pointer-events-none rounded-xl border border-primary/40 bg-primary/5"
            style={{ left: center * itemW, width: itemW }} />

          <div ref={innerRef} className="absolute top-0 left-0 flex items-center" style={{ height: 108, willChange: "transform" }}>
            {fullReel.map((entry, i) => (
              <div key={i} className="flex flex-col items-center justify-center gap-1 shrink-0" style={{ width: itemW }}>
                <Avatar username={entry.username} profilePic={entry.profilePic} size={avatarSize} />
                <span className="text-[10px] font-semibold truncate text-center text-foreground/70"
                  style={{ maxWidth: itemW - 8 }}>
                  {entry.username}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function GiveawayPage() {
  const { user, isLoading } = useAuth();
  const isAdmin = user ? ADMIN_USERNAMES.includes(user.username.toLowerCase()) : false;
  const { playTick, playWin } = useGiveawaySounds();

  const [keyword, setKeyword] = useState("");
  const [savedKeyword, setSavedKeyword] = useState("");
  const [giveaway, setGiveaway] = useState<Giveaway | null>(null);
  const [entries, setEntries] = useState<GiveawayEntry[]>([]);
  // Snapshot of entries captured just before rolling (includes the winner)
  const [animEntries, setAnimEntries] = useState<GiveawayEntry[]>([]);
  const [pendingWinner, setPendingWinner] = useState<GiveawayEntry | null>(null);

  const [rolling, setRolling] = useState(false);
  const [animDone, setAnimDone] = useState(false);
  const [winner, setWinner] = useState<GiveawayEntry | null>(null);
  const [showWinner, setShowWinner] = useState(false);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [spinDuration, setSpinDuration] = useState(4200);
  // Winner chat feed
  const [winnerMessages, setWinnerMessages] = useState<{ content: string; timestamp: number }[]>([]);
  const winnerRevealTimeRef = useRef<number>(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchCurrent = useCallback(async () => {
    try {
      const res = await fetch("/api/giveaway/current");
      if (res.ok) {
        const data = (await res.json()) as { giveaway: Giveaway | null; entries: GiveawayEntry[] };
        setGiveaway(data.giveaway);
        // Only show entries that haven't been won yet
        setEntries(data.entries.filter((e) => !e.wonAt));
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
        const data = (await res.json()) as { winners: Winner[] };
        setWinners(data.winners);
      }
    } catch { /* silent */ }
  }, []);

  useEffect(() => { fetchCurrent(); fetchWinners(); }, []);

  useEffect(() => {
    if (!giveaway || rolling) return;
    const id = setInterval(fetchCurrent, 2000);
    return () => clearInterval(id);
  }, [giveaway?.status, rolling]);

  // Poll winner chat messages while a winner is shown
  useEffect(() => {
    if (!showWinner || !winner) return;
    const since = winnerRevealTimeRef.current;
    const poll = async () => {
      try {
        const res = await fetch(`/api/giveaway/winner-chat?username=${encodeURIComponent(winner.username)}&since=${since}`);
        if (res.ok) {
          const data = (await res.json()) as { messages: { content: string; timestamp: number }[] };
          setWinnerMessages(data.messages);
        }
      } catch { /* silent */ }
    };
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [showWinner, winner]);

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
        setWinner(null); setShowWinner(false); setAnimDone(false);
        await fetchCurrent(); await fetchWinners();
      }
    } finally { setBusy(false); }
  }, [savedKeyword, fetchCurrent, fetchWinners]);

  const handleKeywordChange = (val: string) => {
    setKeyword(val);
    setWinner(null); setShowWinner(false); setAnimDone(false);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => applyKeyword(val), 700);
  };

  const handleRoll = async () => {
    if (entries.length === 0 || !giveaway) { setError("No entries"); return; }
    setError(null);
    setWinner(null); setShowWinner(false); setAnimDone(false);
    setWinnerMessages([]);
    setBusy(true);

    try {
      const res = await fetch("/api/giveaway/roll", { method: "POST" });
      if (!res.ok) {
        const d = (await res.json()) as { error: string };
        setError(d.error);
        setBusy(false);
        return;
      }
      const data = (await res.json()) as { winner: GiveawayEntry; entries: GiveawayEntry[] };
      // Snapshot entries NOW (before removing winner) so animation has the full pool
      setAnimEntries([...entries]);
      // Set winner + start animation in the same state batch
      setPendingWinner(data.winner);
      setRolling(true);
    } catch {
      setBusy(false);
    }
    // handleAnimDone fires when the slot animation finishes
  };

  const handleAnimDone = useCallback(async () => {
    setRolling(false);
    setPendingWinner((w) => {
      if (!w) { setBusy(false); return null; }
      // Reveal winner after a short pause
      setTimeout(async () => {
        winnerRevealTimeRef.current = Date.now();
        setWinnerMessages([]);
        setWinner(w);
        await new Promise((r) => setTimeout(r, 200));
        setShowWinner(true);
        playWin();
        setEntries((prev) => prev.filter((e) => e.username !== w.username));
        await fetchWinners();
        setBusy(false);
      }, 0);
      return w; // keep pendingWinner so slot stays on winner frame
    });
  }, [fetchWinners, playWin]);

  const handleClear = async () => {
    if (!confirm("Clear all giveaway history?")) return;
    setBusy(true);
    try {
      await fetch("/api/giveaway/clear", { method: "DELETE" });
      setGiveaway(null); setEntries([]); setAnimEntries([]);
      setWinner(null); setShowWinner(false); setAnimDone(false);
      setKeyword(""); setSavedKeyword(""); setWinners([]);
      setPendingWinner(null);
    } finally { setBusy(false); }
  };

  if (isLoading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!isAdmin) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
      <Gift className="w-14 h-14 text-muted-foreground/40" />
      <h1 className="text-2xl font-bold">Access Restricted</h1>
      <p className="text-muted-foreground">Giveaway controls are for admins only.</p>
    </div>
  );

  const isActive = giveaway?.status === "active";
  const activeEntries = entries.filter((e) => !e.wonAt);

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="rounded-full flex items-center justify-center shrink-0 border-2 border-primary/40 bg-primary/10" style={{ width: 40, height: 40 }}>
          <Gift className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold leading-tight">Giveaway Bot</h1>
          <p className="text-xs text-muted-foreground">Keyword-based chat giveaways</p>
        </div>
        <a
          href="/giveaway-widget"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ExternalLink className="w-3 h-3" />
          OBS Widget
        </a>
        <AnimatePresence>
          {error && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="ml-auto text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-1">
              {error}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {/* 3-col grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_240px] gap-4 items-start">

        {/* ── LEFT: Controls ── */}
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
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? "bg-green-400 animate-pulse" : "bg-muted-foreground"}`} />
                  <span className="text-muted-foreground truncate">
                    {isActive ? "Listening · " : "Keyword · "}
                    <span className="text-foreground font-mono">{savedKeyword}</span>
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground/50">Type a keyword to activate</span>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground px-0.5">
              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Entries</span>
              <span className="font-bold text-foreground text-sm">{activeEntries.length}</span>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleRoll}
              disabled={busy || rolling || activeEntries.length === 0 || !giveaway}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2.5 text-sm font-semibold transition-colors"
            >
              <Shuffle className="w-4 h-4" />
              {rolling ? "Revealing Winner…" : "Roll Winner"}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={handleClear} disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/3 hover:bg-red-500/15 hover:border-red-500/30 disabled:opacity-40 py-2 text-xs font-semibold text-red-400 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear All
            </motion.button>
          </div>

          {/* Spin duration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <label>Spin Duration</label>
              <span className="font-mono font-semibold text-foreground">{(spinDuration / 1000).toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min={1000} max={60000} step={500}
              value={spinDuration}
              onChange={(e) => setSpinDuration(Number(e.target.value))}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground/40">
              <span>1s</span><span>60s</span>
            </div>
          </div>
        </div>

        {/* ── MIDDLE: Slot machine + Winners log ── */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {showWinner && winner ? "Winner!" : "Winner Reveal"}
              </h2>
              {rolling && <span className="text-xs text-primary animate-pulse">● Revealing</span>}
            </div>

            <HorizontalSlot
              entries={rolling ? animEntries : entries}
              pendingWinner={pendingWinner}
              rolling={rolling}
              onDone={handleAnimDone}
              duration={spinDuration}
            />

            <AnimatePresence>
              {showWinner && winner && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: "spring", bounce: 0.3 }}
                  className="flex items-center gap-4 rounded-xl bg-yellow-500/10 border border-yellow-400/25 px-5 py-4"
                >
                  <Avatar username={winner.username} profilePic={winner.profilePic} size={52} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-yellow-400/70">Winner</p>
                    <p className="text-lg font-bold text-yellow-300 truncate">{winner.username}</p>
                  </div>
                  <Trophy className="w-7 h-7 text-yellow-400 shrink-0" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Past winners log */}
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Past Winners</h2>
            {winners.length === 0 ? (
              <p className="text-center text-muted-foreground/50 text-sm py-4">No winners yet</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {winners.map((w, i) => (
                  <motion.div key={w.id}
                    initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className="flex items-center gap-2.5 rounded-lg bg-white/3 px-3 py-2">
                    <span className="text-[10px] font-mono text-muted-foreground/40 w-4 text-right shrink-0">{i + 1}</span>
                    <Avatar username={w.username} profilePic={w.profilePic} size={26} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{w.username}</p>
                      <p className="text-[10px] text-muted-foreground/50 font-mono">{w.keyword}</p>
                    </div>
                    <Trophy className="w-3 h-3 text-yellow-400/60 shrink-0" />
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Winner chat feed (post-win) OR entry feed ── */}
        {showWinner && winner ? (
          <div className="rounded-2xl border border-yellow-400/20 bg-yellow-500/[0.04] backdrop-blur-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-yellow-400/70">
                {winner.username}'s Chat
              </h2>
              <span className="flex items-center gap-1 text-[10px] font-semibold text-yellow-400">
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" /> LIVE
              </span>
            </div>
            {winnerMessages.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground/50">Waiting for messages…</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1 flex flex-col-reverse">
                <AnimatePresence initial={false}>
                  {[...winnerMessages].reverse().map((msg, i) => (
                    <motion.div key={i}
                      initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-start gap-2.5 rounded-lg bg-yellow-500/10 border border-yellow-400/15 px-3 py-2">
                      <Avatar username={winner.username} profilePic={winner.profilePic} size={24} />
                      <span className="text-sm text-foreground/90 break-words min-w-0">{msg.content}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/8 bg-white/[0.03] backdrop-blur-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Chat Entries</h2>
              {isActive && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-green-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> LIVE
                </span>
              )}
            </div>
            {activeEntries.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground/50">
                  {savedKeyword ? `Waiting for "${savedKeyword}" in chat…` : "Set a keyword to start"}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1 flex flex-col-reverse">
                <AnimatePresence initial={false}>
                  {[...activeEntries].reverse().map((entry) => (
                    <motion.div key={entry.id}
                      initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 bg-white/3 hover:bg-white/6 transition-colors">
                      <Avatar username={entry.username} profilePic={entry.profilePic} size={28} />
                      <span className="flex-1 text-sm font-medium truncate">{entry.username}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
