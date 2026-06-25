import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface BonusHunt { id: number; totalCost: number; status: string }
interface BonusHuntEntry {
  id: number; slotName: string; site: string; baseBet: number;
  bonusType: string; winAmount: number | null; position: number;
}

const BONUS_CFG: Record<string, { label: string; color: string; dot: string }> = {
  normal:       { label: "Normal", color: "#60a5fa", dot: "bg-blue-400" },
  super:        { label: "Super",  color: "#a78bfa", dot: "bg-violet-400" },
  five_scatter: { label: "🔥",    color: "#fbbf24", dot: "bg-amber-400" },
};

function avgBuyFor(baseBet: number, bonusType: string) {
  if (bonusType === "five_scatter") return 0;
  return baseBet * (bonusType === "super" ? 200 : 100);
}

function avgBuyDisplay(baseBet: number, bonusType: string) {
  if (bonusType === "five_scatter") return "🔥";
  return `$${fmt(avgBuyFor(baseBet, bonusType))}`;
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function StatPill({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex flex-col items-center px-4 py-1.5 rounded-xl bg-black/30 border border-white/8 min-w-[90px]">
      <span className="text-[10px] uppercase tracking-widest text-white/35 font-semibold mb-0.5">{label}</span>
      <span className={`text-sm font-bold tabular-nums ${color ?? "text-white/90"}`}>{value}</span>
    </div>
  );
}

export default function BonusHuntWidget() {
  const [hunt, setHunt] = useState<BonusHunt | null>(null);
  const [entries, setEntries] = useState<BonusHuntEntry[]>([]);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/bonus-hunt/current");
      if (!res.ok) return;
      const data = await res.json() as { hunt: BonusHunt | null; entries: BonusHuntEntry[] };
      setHunt(data.hunt);
      setEntries(data.entries);
    } catch {}
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 2500);
    return () => clearInterval(id);
  }, [fetchState]);

  const opened = entries.filter((e) => e.winAmount !== null);
  const pending = entries.filter((e) => e.winAmount === null);
  const current = hunt?.status === "opening" ? pending[0] ?? null : null;
  const totalWon = opened.reduce((s, e) => s + (e.winAmount ?? 0), 0);
  const pnl = hunt ? totalWon - hunt.totalCost : 0;
  const avgMulti = opened.length > 0
    ? opened.reduce((s, e) => s + (e.winAmount ?? 0) / e.baseBet, 0) / opened.length
    : null;
  const neededPerBonus = hunt && pending.length > 0
    ? (hunt.totalCost - totalWon) / pending.length
    : null;
  const progress = entries.length > 0 ? opened.length / entries.length : 0;
  const lastThree = [...opened].slice(-3).reverse();

  const cfg = current ? (BONUS_CFG[current.bonusType] ?? BONUS_CFG.normal) : null;

  return (
    <div className="w-full h-full flex items-end justify-start p-0 m-0 bg-transparent"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>

      <AnimatePresence mode="wait">

        {/* ── No hunt / collecting ── */}
        {(!hunt || hunt.status === "collecting") && (
          <motion.div key="idle"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-white/10 bg-black/50 backdrop-blur-md">
            <div className="w-2 h-2 rounded-full bg-white/30" />
            <span className="text-white/50 text-sm font-semibold tracking-wide">
              {!hunt ? "No bonus hunt active" : `Collecting bonuses — ${entries.length} added`}
            </span>
          </motion.div>
        )}

        {/* ── Opening ── */}
        {hunt?.status === "opening" && (
          <motion.div key="opening"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="w-full space-y-2">

            {/* Main card */}
            <div className="rounded-2xl border border-white/10 bg-black/60 backdrop-blur-md overflow-hidden">

              {/* Top bar: branding + progress */}
              <div className="flex items-center gap-3 px-4 py-2.5 border-b border-white/[0.07] bg-white/[0.03]">
                <div className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary/80">Bonus Hunt</span>
                </div>
                <div className="flex-1 flex items-center gap-2 ml-2">
                  <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden">
                    <motion.div className="h-full rounded-full bg-primary"
                      initial={{ width: 0 }} animate={{ width: `${progress * 100}%` }}
                      transition={{ duration: 0.5, ease: "easeOut" }} />
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-white/50 shrink-0">
                    {opened.length}/{entries.length}
                  </span>
                </div>
                <span className="text-[11px] text-white/30 shrink-0 tabular-nums">
                  Cost: <span className="text-white/60 font-semibold">${fmt(hunt.totalCost)}</span>
                </span>
              </div>

              <div className="flex items-stretch">
                {/* Current slot — big center focus */}
                <div className="flex-1 px-5 py-4">
                  {current ? (
                    <AnimatePresence mode="wait">
                      <motion.div key={current.id}
                        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.25 }}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] uppercase tracking-[0.15em] text-white/30 font-semibold">Now Opening</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold border"
                            style={{ color: cfg!.color, borderColor: `${cfg!.color}40`, background: `${cfg!.color}18` }}>
                            {BONUS_CFG[current.bonusType]?.label ?? "Normal"}
                          </span>
                        </div>
                        <p className="text-2xl font-extrabold text-white leading-tight tracking-tight">
                          {current.slotName}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-[11px] text-white/35">
                          <span>Bet <span className="text-white/55 font-semibold">${fmt(current.baseBet)}</span></span>
                          <span>Avg buy <span className="text-white/55 font-semibold">{avgBuyDisplay(current.baseBet, current.bonusType)}</span></span>
                          <span className="text-white/20">#{current.position + 1}</span>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                      <span className="text-lg font-bold text-primary">All bonuses opened!</span>
                    </div>
                  )}
                </div>

                {/* Right: recent results */}
                {lastThree.length > 0 && (
                  <div className="w-[180px] border-l border-white/[0.06] py-3 px-3 flex flex-col gap-1.5 justify-center bg-black/20">
                    <p className="text-[9px] uppercase tracking-widest text-white/25 font-bold mb-0.5 px-1">Recent</p>
                    <AnimatePresence>
                      {lastThree.map((e) => {
                        const multi = (e.winAmount ?? 0) / e.baseBet;
                        const beat = (e.winAmount ?? 0) >= avgBuyFor(e.baseBet, e.bonusType);
                        return (
                          <motion.div key={e.id}
                            initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}
                            className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/[0.04]">
                            <div className={`w-1 h-1 rounded-full shrink-0 ${BONUS_CFG[e.bonusType]?.dot ?? "bg-blue-400"}`} />
                            <span className="text-[11px] text-white/60 truncate flex-1 font-medium">{e.slotName}</span>
                            <span className={`text-[11px] font-bold tabular-nums shrink-0 ${beat ? "text-primary" : "text-red-400"}`}>
                              {multi.toFixed(0)}x
                            </span>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>

            {/* Stats row */}
            <div className="flex items-center gap-2">
              <StatPill label="Total Won" value={`$${fmt(totalWon)}`}
                color={totalWon >= hunt.totalCost ? "text-primary" : "text-white/80"} />
              <StatPill label="P&L"
                value={`${pnl >= 0 ? "+" : ""}$${fmt(pnl)}`}
                color={pnl >= 0 ? "text-primary" : "text-red-400"} />
              {avgMulti !== null && (
                <StatPill label="Avg Multi" value={`${avgMulti.toFixed(1)}x`} color="text-amber-400" />
              )}
              {neededPerBonus !== null && (
                <StatPill label="Need/Bonus" value={`$${fmt(neededPerBonus)}`} color="text-white/60" />
              )}
              <div className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/30 border border-white/8">
                <span className="text-[10px] text-white/30 uppercase tracking-wider font-semibold">Remaining</span>
                <span className="text-sm font-bold text-white/70 tabular-nums">{pending.length}</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Completed ── */}
        {hunt?.status === "completed" && (
          <motion.div key="completed"
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="w-full">
            <div className="rounded-2xl border border-primary/30 bg-black/60 backdrop-blur-md overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-2.5 border-b border-white/[0.07] bg-primary/8">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-primary/80">Bonus Hunt Complete</span>
              </div>
              <div className="flex items-center px-5 py-4 gap-6">
                <div>
                  <p className="text-[10px] text-white/30 uppercase tracking-widest font-semibold mb-0.5">Total Won</p>
                  <p className="text-3xl font-extrabold text-white tabular-nums">${fmt(totalWon)}</p>
                </div>
                <div className={`px-4 py-2 rounded-xl border font-bold text-lg tabular-nums ${
                  pnl >= 0 ? "bg-primary/15 border-primary/30 text-primary" : "bg-red-500/15 border-red-500/30 text-red-400"
                }`}>
                  {pnl >= 0 ? "+" : ""}${fmt(pnl)}
                </div>
                <div className="flex gap-2 ml-auto">
                  <StatPill label="Slots" value={`${entries.length}`} />
                  {avgMulti !== null && <StatPill label="Avg Multi" value={`${avgMulti.toFixed(1)}x`} color="text-amber-400" />}
                  <StatPill label="Cost" value={`$${fmt(hunt.totalCost)}`} />
                </div>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
