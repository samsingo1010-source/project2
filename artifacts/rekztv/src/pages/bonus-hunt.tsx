import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Play, RotateCcw, Target, TrendingUp, TrendingDown, Trophy, Gamepad2, ChevronRight, DollarSign } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const ADMIN_USERNAMES = ["rekztv", "azlo26"];

interface BonusHunt { id: number; totalCost: number; status: string; createdAt: string }
interface BonusHuntEntry {
  id: number; huntId: number; slotName: string; site: string; baseBet: number;
  bonusType: string; winAmount: number | null; position: number; openedAt: string | null;
}

const BONUS_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  normal:       { label: "Normal",    color: "text-blue-400",   bg: "bg-blue-500/15 border-blue-500/25" },
  super:        { label: "Super",     color: "text-violet-400", bg: "bg-violet-500/15 border-violet-500/25" },
  five_scatter: { label: "5 Scatter", color: "text-amber-400",  bg: "bg-amber-500/15 border-amber-500/25" },
};

function BonusTypeBadge({ type }: { type: string }) {
  const cfg = BONUS_LABELS[type] ?? BONUS_LABELS.normal;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${cfg.color} ${cfg.bg}`}>
      {cfg.label}
    </span>
  );
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Stats bar ─────────────────────────────────────────────────────────────────
function StatsBar({ hunt, entries }: { hunt: BonusHunt; entries: BonusHuntEntry[] }) {
  const opened = entries.filter((e) => e.winAmount !== null);
  const totalWon = opened.reduce((s, e) => s + (e.winAmount ?? 0), 0);
  const totalBuys = entries.reduce((s, e) => s + e.baseBet * 100, 0);
  const pnl = totalWon - hunt.totalCost;
  const avgMulti = opened.length > 0
    ? opened.reduce((s, e) => s + (e.winAmount ?? 0) / (e.baseBet * 100), 0) / opened.length
    : null;
  const neededPerBonus = opened.length < entries.length
    ? (hunt.totalCost - totalWon) / (entries.length - opened.length)
    : null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {[
        { label: "Hunt Cost", value: `$${fmt(hunt.totalCost)}`, sub: `${entries.length} bonuses`, icon: Target, color: "text-muted-foreground" },
        { label: "Won So Far", value: `$${fmt(totalWon)}`, sub: `of $${fmt(totalBuys)} avg buys`, icon: TrendingUp, color: totalWon >= hunt.totalCost ? "text-primary" : "text-muted-foreground" },
        { label: "P&L", value: `${pnl >= 0 ? "+" : ""}$${fmt(pnl)}`, sub: opened.length > 0 ? `${opened.length}/${entries.length} opened` : "not started", icon: pnl >= 0 ? TrendingUp : TrendingDown, color: pnl >= 0 ? "text-primary" : "text-red-400" },
        { label: avgMulti !== null ? "Avg Multi" : "Need/Bonus", value: avgMulti !== null ? `${avgMulti.toFixed(2)}x` : neededPerBonus ? `$${fmt(neededPerBonus)}` : "—", sub: avgMulti !== null ? "across opened" : "to break even", icon: Trophy, color: "text-amber-400" },
      ].map(({ label, value, sub, icon: Icon, color }) => (
        <div key={label} className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3">
          <div className="flex items-center gap-2 mb-1">
            <Icon className={`w-3.5 h-3.5 ${color} shrink-0`} />
            <span className="text-[11px] text-muted-foreground/60 uppercase tracking-wider font-semibold">{label}</span>
          </div>
          <p className={`text-lg font-bold tabular-nums ${color}`}>{value}</p>
          <p className="text-[11px] text-muted-foreground/40 mt-0.5">{sub}</p>
        </div>
      ))}
    </div>
  );
}

// ── Entry row (collecting phase) ──────────────────────────────────────────────
function EntryRowCollecting({ entry, onRemove, busy }: { entry: BonusHuntEntry; onRemove: () => void; busy: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 12 }}
      className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.02] px-3 py-2.5">
      <span className="text-[10px] text-primary/50 font-bold w-5 shrink-0 tabular-nums">#{entry.position + 1}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-foreground truncate">{entry.slotName}</span>
          <BonusTypeBadge type={entry.bonusType} />
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          {entry.site && <span className="text-[11px] text-muted-foreground/50 truncate">{entry.site}</span>}
          <span className="text-[11px] text-muted-foreground/50">Bet: <span className="text-foreground/60 font-medium">${fmt(entry.baseBet)}</span></span>
          <span className="text-[11px] text-muted-foreground/50">Avg buy: <span className="text-foreground/60 font-medium">${fmt(entry.baseBet * 100)}</span></span>
        </div>
      </div>
      <button onClick={onRemove} disabled={busy}
        className="text-muted-foreground/30 hover:text-red-400 transition-colors disabled:opacity-30 shrink-0">
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}

// ── Entry row (result display) ────────────────────────────────────────────────
function EntryRowResult({ entry, index }: { entry: BonusHuntEntry; index: number }) {
  const avgBuy = entry.baseBet * 100;
  const multi = entry.winAmount != null ? entry.winAmount / avgBuy : null;
  const profit = entry.winAmount != null ? entry.winAmount - avgBuy : null;
  return (
    <div className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
      entry.winAmount != null ? "border-white/8 bg-white/[0.02]" : "border-white/4 bg-white/[0.01] opacity-40"
    }`}>
      <span className="text-[10px] text-primary/50 font-bold w-5 shrink-0 tabular-nums">#{index + 1}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-foreground truncate">{entry.slotName}</span>
          <BonusTypeBadge type={entry.bonusType} />
        </div>
        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
          {entry.site && <span className="text-[11px] text-muted-foreground/40">{entry.site}</span>}
          <span className="text-[11px] text-muted-foreground/40">Avg buy: ${fmt(avgBuy)}</span>
        </div>
      </div>
      {entry.winAmount != null ? (
        <div className="text-right shrink-0">
          <p className="text-sm font-bold tabular-nums text-foreground">${fmt(entry.winAmount)}</p>
          <p className="text-[11px] tabular-nums">
            <span className={`font-semibold ${multi! >= 1 ? "text-primary" : "text-red-400"}`}>{multi!.toFixed(2)}x</span>
            <span className={`ml-1.5 ${profit! >= 0 ? "text-primary/60" : "text-red-400/60"}`}>
              {profit! >= 0 ? "+" : ""}${fmt(profit!)}
            </span>
          </p>
        </div>
      ) : (
        <span className="text-[11px] text-muted-foreground/30 italic shrink-0">pending</span>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function BonusHuntPage() {
  const { user } = useAuth();
  const isAdmin = user ? ADMIN_USERNAMES.includes(user.username.toLowerCase()) : false;

  const [hunt, setHunt] = useState<BonusHunt | null>(null);
  const [entries, setEntries] = useState<BonusHuntEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create form
  const [totalCostInput, setTotalCostInput] = useState("");

  // Add entry form
  const [slotName, setSlotName] = useState("");
  const [site, setSite] = useState("");
  const [baseBet, setBaseBet] = useState("");
  const [bonusType, setBonusType] = useState("normal");

  // Opening — win input
  const [winInput, setWinInput] = useState("");

  const fetchState = useCallback(async () => {
    const res = await fetch("/api/bonus-hunt/current");
    if (!res.ok) return;
    const data = await res.json() as { hunt: BonusHunt | null; entries: BonusHuntEntry[] };
    setHunt(data.hunt);
    setEntries(data.entries);
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 3000);
    return () => clearInterval(id);
  }, [fetchState]);

  async function api(path: string, method = "POST", body?: object) {
    setBusy(true); setError(null);
    try {
      const res = await fetch(`/api/bonus-hunt/${path}`, {
        method, headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) { setError(data.error ?? "Error"); return false; }
      await fetchState();
      return true;
    } catch { setError("Network error"); return false; }
    finally { setBusy(false); }
  }

  async function createHunt() {
    const cost = parseFloat(totalCostInput);
    if (!cost || cost <= 0) { setError("Enter a valid total cost"); return; }
    const ok = await api("create", "POST", { totalCost: cost });
    if (ok) setTotalCostInput("");
  }

  async function addEntry() {
    if (!slotName.trim()) { setError("Enter a slot name"); return; }
    const bet = parseFloat(baseBet);
    if (!bet || bet <= 0) { setError("Enter a valid base bet"); return; }
    const ok = await api("entry/add", "POST", { slotName: slotName.trim(), site: site.trim(), baseBet: bet, bonusType });
    if (ok) { setSlotName(""); setSite(""); setBaseBet(""); setBonusType("normal"); }
  }

  async function removeEntry(id: number) {
    await api(`entry/${id}`, "DELETE");
  }

  async function startHunt() { await api("start"); }
  async function resetHunt() {
    if (!confirm("Delete this hunt? This cannot be undone.")) return;
    await api("reset");
  }

  async function submitResult(entryId: number) {
    const win = parseFloat(winInput);
    if (isNaN(win) || win < 0) { setError("Enter a valid win amount"); return; }
    const ok = await api(`entry/${entryId}/result`, "POST", { winAmount: win });
    if (ok) setWinInput("");
  }

  const collecting = hunt?.status === "collecting";
  const opening = hunt?.status === "opening";
  const completed = hunt?.status === "completed";

  const openedEntries = entries.filter((e) => e.winAmount !== null);
  const pendingEntries = entries.filter((e) => e.winAmount === null);
  const currentEntry = opening ? pendingEntries[0] ?? null : null;

  // Summary stats for completed
  const totalWon = openedEntries.reduce((s, e) => s + (e.winAmount ?? 0), 0);
  const pnl = hunt ? totalWon - hunt.totalCost : 0;
  const bestEntry = openedEntries.reduce<BonusHuntEntry | null>((best, e) => {
    if (!best) return e;
    return (e.winAmount ?? 0) / (e.baseBet * 100) > (best.winAmount ?? 0) / (best.baseBet * 100) ? e : best;
  }, null);

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Target className="w-6 h-6 text-primary" /> Bonus Hunt
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Collect bonuses, then open them all — avg buy = 100× base bet
          </p>
        </div>
        {isAdmin && hunt && (
          <button onClick={resetHunt} disabled={busy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-medium transition-colors disabled:opacity-40">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Hunt
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</div>
      )}

      <AnimatePresence mode="wait">

        {/* ── No hunt ── */}
        {!hunt && (
          <motion.div key="no-hunt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="max-w-sm mx-auto rounded-2xl border border-white/8 bg-white/[0.03] p-8 space-y-6 text-center">
            <div>
              <Target className="w-10 h-10 text-primary/60 mx-auto mb-3" />
              <h2 className="text-lg font-semibold">Start a Bonus Hunt</h2>
              <p className="text-sm text-muted-foreground mt-1">Enter the total cost of your hunt to begin</p>
            </div>
            {isAdmin ? (
              <div className="space-y-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 text-sm pointer-events-none">$</span>
                  <input type="number" min="0.01" step="0.01" value={totalCostInput} onChange={(e) => setTotalCostInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && createHunt()}
                    placeholder="Total hunt cost"
                    className="w-full bg-white/5 border border-white/10 rounded-lg pl-7 pr-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/40" />
                </div>
                <button onClick={createHunt} disabled={busy || !totalCostInput}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 py-2.5 text-sm font-semibold transition-colors">
                  <Play className="w-4 h-4" /> Create Hunt
                </button>
              </div>
            ) : (
              <p className="text-muted-foreground/50 text-sm">No bonus hunt active right now.</p>
            )}
          </motion.div>
        )}

        {/* ── Collecting phase ── */}
        {collecting && (
          <motion.div key="collecting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="space-y-5">
            <StatsBar hunt={hunt!} entries={entries} />

            <div className="grid md:grid-cols-5 gap-5">
              {/* Add form */}
              {isAdmin && (
                <div className="md:col-span-2 rounded-2xl border border-white/8 bg-white/[0.03] p-5 space-y-3 h-fit">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Add Bonus</h2>

                  <input type="text" value={slotName} onChange={(e) => setSlotName(e.target.value)}
                    placeholder="Slot name *"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/40" />

                  <input type="text" value={site} onChange={(e) => setSite(e.target.value)}
                    placeholder="Site (e.g. Stake)"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/40" />

                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 text-sm pointer-events-none">$</span>
                    <input type="number" min="0.01" step="0.01" value={baseBet} onChange={(e) => setBaseBet(e.target.value)}
                      placeholder="Base bet"
                      className="w-full bg-white/5 border border-white/10 rounded-lg pl-7 pr-3 py-2 text-sm text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/40" />
                  </div>
                  {baseBet && parseFloat(baseBet) > 0 && (
                    <p className="text-[11px] text-muted-foreground/50 -mt-1">
                      Avg buy: <span className="text-foreground/60 font-semibold">${fmt(parseFloat(baseBet) * 100)}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-1.5">
                    {Object.entries(BONUS_LABELS).map(([val, cfg]) => (
                      <button key={val} onClick={() => setBonusType(val)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                          bonusType === val ? `${cfg.color} ${cfg.bg}` : "border-white/8 text-muted-foreground/50 hover:border-white/20"
                        }`}>
                        {cfg.label}
                      </button>
                    ))}
                  </div>

                  <button onClick={addEntry} disabled={busy || !slotName.trim() || !baseBet}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-white/8 hover:bg-white/12 border border-white/12 disabled:opacity-40 py-2 text-sm font-medium transition-colors">
                    <Plus className="w-4 h-4" /> Add Slot
                  </button>
                </div>
              )}

              {/* Slot list */}
              <div className={`${isAdmin ? "md:col-span-3" : "md:col-span-5"} space-y-3`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Slots Added <span className="text-primary ml-1">{entries.length}</span>
                  </h2>
                  {isAdmin && entries.length > 0 && (
                    <button onClick={startHunt} disabled={busy}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-primary hover:bg-primary/80 disabled:opacity-40 text-xs font-semibold transition-colors">
                      <Play className="w-3.5 h-3.5" /> Start Opening
                    </button>
                  )}
                </div>
                {entries.length === 0 && (
                  <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-muted-foreground/40 text-sm">
                    No slots added yet
                  </div>
                )}
                <AnimatePresence>
                  {entries.map((e) => (
                    <EntryRowCollecting key={e.id} entry={e} onRemove={() => removeEntry(e.id)} busy={busy} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Opening phase ── */}
        {opening && (
          <motion.div key="opening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/20 text-primary animate-pulse">● Opening</span>
              <div className="flex-1 bg-white/5 rounded-full h-1.5 overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${(openedEntries.length / entries.length) * 100}%` }} />
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">{openedEntries.length}/{entries.length}</span>
            </div>

            <StatsBar hunt={hunt!} entries={entries} />

            {/* Current slot */}
            {currentEntry && (
              <div className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/8 via-white/[0.02] to-transparent p-6 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-6 h-6 text-primary/70" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h2 className="text-xl font-bold text-foreground">{currentEntry.slotName}</h2>
                      <BonusTypeBadge type={currentEntry.bonusType} />
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground/60 flex-wrap">
                      {currentEntry.site && <span>{currentEntry.site}</span>}
                      <span>Base bet: <span className="text-foreground/70 font-medium">${fmt(currentEntry.baseBet)}</span></span>
                      <span>Avg buy: <span className="text-foreground/70 font-medium">${fmt(currentEntry.baseBet * 100)}</span></span>
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground/40 shrink-0">#{currentEntry.position + 1}</span>
                </div>

                {isAdmin && (
                  <div className="flex gap-3">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 pointer-events-none">
                        <DollarSign className="w-4 h-4" />
                      </span>
                      <input type="number" min="0" step="0.01" value={winInput}
                        onChange={(e) => setWinInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && submitResult(currentEntry.id)}
                        placeholder="Win amount"
                        className="w-full bg-white/5 border border-white/15 rounded-xl pl-9 pr-3 py-3 text-base font-semibold text-foreground outline-none focus:border-primary/50 placeholder:text-muted-foreground/30" />
                    </div>
                    <button onClick={() => submitResult(currentEntry.id)} disabled={busy || !winInput}
                      className="flex items-center gap-2 px-5 rounded-xl bg-primary hover:bg-primary/80 disabled:opacity-40 text-sm font-semibold transition-colors shrink-0">
                      <ChevronRight className="w-4 h-4" /> Confirm
                    </button>
                  </div>
                )}
                {winInput && parseFloat(winInput) >= 0 && (
                  <p className="text-xs text-muted-foreground/50">
                    Multiplier: <span className="text-foreground/70 font-semibold">{(parseFloat(winInput) / (currentEntry.baseBet * 100)).toFixed(2)}x</span>
                    {" · "}
                    P&L: <span className={parseFloat(winInput) >= currentEntry.baseBet * 100 ? "text-primary/70" : "text-red-400/70"}>
                      {parseFloat(winInput) - currentEntry.baseBet * 100 >= 0 ? "+" : ""}${fmt(parseFloat(winInput) - currentEntry.baseBet * 100)}
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Opened so far */}
            {openedEntries.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/40">Opened</h3>
                {[...openedEntries].reverse().map((e, i) => (
                  <EntryRowResult key={e.id} entry={e} index={e.position} />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ── Completed ── */}
        {completed && (
          <motion.div key="completed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="space-y-6">
            {/* Summary card */}
            <div className="relative rounded-3xl border border-primary/25 bg-gradient-to-b from-primary/8 via-white/[0.02] to-transparent overflow-hidden p-8">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-40 bg-primary/15 blur-3xl rounded-full pointer-events-none" />
              <div className="relative z-10 text-center space-y-3">
                <p className="text-[11px] uppercase tracking-[0.2em] text-primary/50 font-bold">Hunt Complete</p>
                <div>
                  <p className="text-4xl font-extrabold tabular-nums text-foreground">${fmt(totalWon)}</p>
                  <p className="text-muted-foreground/50 text-sm mt-1">total won from {entries.length} bonuses</p>
                </div>
                <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold border ${
                  pnl >= 0 ? "bg-primary/15 border-primary/30 text-primary" : "bg-red-500/15 border-red-500/30 text-red-400"
                }`}>
                  {pnl >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {pnl >= 0 ? "+" : ""}${fmt(pnl)} P&L vs ${fmt(hunt!.totalCost)} cost
                </div>
                {bestEntry && (
                  <p className="text-xs text-muted-foreground/50">
                    Best: <span className="text-foreground/70 font-semibold">{bestEntry.slotName}</span>
                    {" "}— <span className="text-primary/80 font-semibold">{((bestEntry.winAmount ?? 0) / (bestEntry.baseBet * 100)).toFixed(2)}x</span>
                    {" · "}${fmt(bestEntry.winAmount ?? 0)}
                  </p>
                )}
              </div>
            </div>

            <StatsBar hunt={hunt!} entries={entries} />

            {/* Full results list */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/40">All Results</h3>
              {[...entries].sort((a, b) => (b.winAmount ?? 0) / (b.baseBet * 100) - (a.winAmount ?? 0) / (a.baseBet * 100)).map((e) => (
                <EntryRowResult key={e.id} entry={e} index={e.position} />
              ))}
            </div>

            {isAdmin && (
              <button onClick={() => api("reset")}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/80 py-3 text-sm font-semibold transition-colors">
                <Plus className="w-4 h-4" /> New Hunt
              </button>
            )}
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
