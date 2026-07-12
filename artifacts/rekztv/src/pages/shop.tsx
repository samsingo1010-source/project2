import { useState, useEffect, useCallback } from "react";
import { ShoppingBag, Coins, DollarSign, Tv2, CheckCircle, Loader2, LogIn, MessageSquare, Clock, Check, XCircle } from "lucide-react";
import { SiKick } from "react-icons/si";
import { useAuth } from "@/hooks/use-auth";
import { usePointsContext } from "@/context/points-context";
import { Dialog, DialogContent } from "@/components/ui/dialog";

type ItemType = "money_tip" | "slot_call" | "bj_hand" | "keno_call" | "mines_game";

interface ShopItem {
  id: number;
  type: ItemType;
  label: string;
  value: string;
  pointsCost: number;
  active: boolean;
}

interface UserRedemption {
  id: number;
  status: "pending" | "completed" | "declined";
  slotName: string | null;
  kenoNumbers: string | null;
  kenoVolatility: string | null;
  minesCount: number | null;
  minesGames: number | null;
  minesPicks: string | null;
  payoutAmount: string | null;
  createdAt: string;
  itemLabel: string;
  itemType: ItemType;
  itemValue: string;
  itemPointsCost: number;
}

function TypeBadge({ type }: { type: ItemType }) {
  if (type === "money_tip") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
      <DollarSign className="w-3 h-3" /> Money Tip
    </span>
  );
  if (type === "bj_hand") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
      🃏 BJ Hand
    </span>
  );
  if (type === "keno_call") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">
      🎱 Keno Call
    </span>
  );
  if (type === "mines_game") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold">
      💣 Mines
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold">
      <Tv2 className="w-3 h-3" /> Slot Call
    </span>
  );
}

// ── Mines multiplier helper ─────────────────────────────────────────────────────
// Probability of picking k safe tiles with b mines in a 5×5 grid (Stake formula, 1% edge)
function minesMultiplier(bombs: number, picks: number): number {
  if (bombs + picks > 25) return 0;
  let num = 1, den = 1;
  for (let i = 0; i < picks; i++) {
    num *= (25 - i);
    den *= (25 - bombs - i);
  }
  return 0.99 * (num / den);
}

const MINES_GAME_OPTIONS = [5, 10, 25] as const;

interface MinesPromptProps {
  item: ShopItem;
  onConfirm: (minesCount: number, minesGames: number, picks: number[]) => void;
  onCancel: () => void;
}

function MinesPrompt({ item, onConfirm, onCancel }: MinesPromptProps) {
  const [bombCount, setBombCount] = useState(3);
  const [picks, setPicks] = useState<Set<number>>(new Set());
  const [games, setGames] = useState<5 | 10 | 25 | null>(null);

  const togglePick = (idx: number) => {
    setPicks((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) { next.delete(idx); return next; }
      const maxPicks = 25 - bombCount;
      if (next.size < maxPicks) { next.add(idx); }
      return next;
    });
  };

  const pickCount = picks.size;
  const maxBombs = Math.max(1, 25 - pickCount);
  const canConfirm = games !== null && pickCount >= 1;

  return (
    <Dialog open onOpenChange={(v) => !v && onCancel()}>
      <DialogContent
        className="max-w-sm w-[calc(100vw-2rem)] sm:w-full p-0 overflow-hidden border border-white/10 gap-0 max-h-[90vh] flex flex-col"
        style={{ background: "rgba(8,12,24,0.97)", backdropFilter: "blur(24px)" }}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-white/8 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center shrink-0 text-lg">
              💣
            </div>
            <div className="min-w-0">
              <div className="mb-1"><TypeBadge type={item.type} /></div>
              <h2 className="text-base font-bold text-foreground leading-tight truncate">{item.label}</h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">

          {/* Bomb count selector */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Mines</p>
              <span className="text-orange-400 font-black text-lg tabular-nums">{bombCount} 💣</span>
            </div>
            <input
              type="range" min={1} max={maxBombs} value={Math.min(bombCount, maxBombs)}
              onChange={(e) => {
                const n = Number(e.target.value);
                setBombCount(n);
                setPicks((prev) => {
                  const maxPicks = 25 - n;
                  if (prev.size <= maxPicks) return prev;
                  return new Set(Array.from(prev).slice(0, maxPicks));
                });
              }}
              className="w-full accent-orange-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-muted-foreground/50 mt-1 px-0.5">
              <span>1</span><span>{maxBombs}</span>
            </div>
          </div>

          {/* 5×5 diamond grid — click to reveal picks */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Click diamonds to pick
              </p>
              <span className={`text-xs font-semibold tabular-nums ${pickCount === 0 ? "text-muted-foreground/40" : "text-cyan-400"}`}>
                {pickCount} picked
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 25 }, (_, idx) => {
                const isPicked = picks.has(idx);
                const maxReached = !isPicked && picks.size >= (25 - bombCount);
                return (
                  <button
                    key={idx}
                    onClick={() => !maxReached && togglePick(idx)}
                    disabled={maxReached}
                    className={`aspect-square rounded-lg text-base transition-all flex items-center justify-center ${
                      isPicked
                        ? "bg-cyan-500/20 border-2 border-cyan-400/70 shadow-[0_0_8px_rgba(6,182,212,0.3)]"
                        : maxReached
                          ? "bg-white/3 border border-white/5 opacity-30 cursor-not-allowed"
                          : "bg-white/5 border border-white/10 hover:bg-cyan-500/10 hover:border-cyan-400/30"
                    }`}
                  >
                    {isPicked ? "💎" : <span className="text-white/20 text-sm">◇</span>}
                  </button>
                );
              })}
            </div>
            {pickCount > 0 && (
              <div className="flex items-center justify-center gap-3 mt-2">
                <span className="text-xs text-muted-foreground/60">
                  {pickCount} pick{pickCount !== 1 ? "s" : ""} · {bombCount} bomb{bombCount !== 1 ? "s" : ""}
                </span>
                <span className={`text-xs font-black tabular-nums ${
                  minesMultiplier(bombCount, pickCount) >= 10 ? "text-red-400"
                  : minesMultiplier(bombCount, pickCount) >= 3 ? "text-orange-400"
                  : "text-amber-400"
                }`}>
                  {minesMultiplier(bombCount, pickCount).toFixed(2)}× if hit
                </span>
              </div>
            )}
          </div>

          {/* Games selector */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              Number of games
            </p>
            <div className="grid grid-cols-3 gap-2">
              {MINES_GAME_OPTIONS.map((n) => {
                const dollarPerGame = (Number(item.value) / n).toFixed(2);
                return (
                  <button
                    key={n}
                    onClick={() => setGames(n)}
                    className={`flex flex-col items-center gap-0.5 py-3 rounded-xl border text-center transition-all ${
                      games === n
                        ? "bg-orange-500/15 border-orange-500/40 text-orange-300"
                        : "bg-white/3 border-white/8 text-muted-foreground hover:bg-white/6"
                    }`}
                  >
                    <span className="font-bold text-sm">{n} games</span>
                    <span className="text-[11px] font-semibold text-green-400">${dollarPerGame}/game</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2.5">
            <button onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground text-sm font-semibold hover:bg-white/8 transition-all">
              Cancel
            </button>
            <button
              onClick={() => canConfirm && onConfirm(Math.min(bombCount, maxBombs), games!, Array.from(picks).sort((a, b) => a - b))}
              disabled={!canConfirm}
              className="flex-1 py-2.5 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-300 text-sm font-bold hover:bg-orange-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {pickCount === 0
                ? "Select at least 1 diamond"
                : games === null
                  ? "Choose game count"
                  : `Redeem · ${item.pointsCost.toLocaleString()} pts`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface SlotPromptProps {
  item: ShopItem;
  onConfirm: (slotName: string) => void;
  onCancel: () => void;
}

function SlotPrompt({ item, onConfirm, onCancel }: SlotPromptProps) {
  const [slotName, setSlotName] = useState("");

  return (
    <Dialog open onOpenChange={(v) => !v && onCancel()}>
      <DialogContent
        className="max-w-md w-[calc(100vw-2rem)] sm:w-full p-0 overflow-hidden border border-white/10 gap-0"
        style={{ background: "rgba(8,12,24,0.97)", backdropFilter: "blur(24px)" }}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center shrink-0">
              <Tv2 className="w-5 h-5 text-purple-400" />
            </div>
            <div className="min-w-0">
              <div className="mb-1"><TypeBadge type={item.type} /></div>
              <h2 className="text-base font-bold text-foreground leading-tight truncate">{item.label}</h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Slot name</p>
            <input
              autoFocus
              value={slotName}
              onChange={(e) => setSlotName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && slotName.trim()) onConfirm(slotName.trim());
              }}
              placeholder="e.g. Book of Dead, Gates of Olympus…"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:border-purple-500/50 focus:bg-purple-500/5 outline-none text-sm text-foreground placeholder:text-muted-foreground/40 transition-all"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground text-sm font-semibold hover:bg-white/8 transition-all">
              Cancel
            </button>
            <button
              onClick={() => slotName.trim() && onConfirm(slotName.trim())}
              disabled={!slotName.trim()}
              className="flex-1 py-2.5 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 text-sm font-bold hover:bg-purple-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed">
              Redeem · {item.pointsCost.toLocaleString()} pts
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const VOLATILITY_OPTIONS = [
  { value: "low", label: "Low", desc: "Safer, smaller swings", color: "green" },
  { value: "medium", label: "Medium", desc: "Balanced risk", color: "amber" },
  { value: "high", label: "High", desc: "Extreme variance", color: "red" },
] as const;

interface KenoPromptProps {
  item: ShopItem;
  onConfirm: (numbers: number[], volatility: string) => void;
  onCancel: () => void;
}

function KenoPrompt({ item, onConfirm, onCancel }: KenoPromptProps) {
  const [selected, setSelected] = useState<number[]>([]);
  const [volatility, setVolatility] = useState<"low" | "medium" | "high" | "">("");

  const toggle = (n: number) => {
    setSelected((prev) =>
      prev.includes(n)
        ? prev.filter((x) => x !== n)
        : prev.length < 10
          ? [...prev, n]
          : prev
    );
  };

  const canConfirm = selected.length >= 3 && selected.length <= 10 && volatility !== "";

  return (
    <Dialog open onOpenChange={(v) => !v && onCancel()}>
      <DialogContent
        className="max-w-lg w-[calc(100vw-2rem)] sm:w-full p-0 overflow-hidden border border-white/10 gap-0 max-h-[90vh] flex flex-col"
        style={{ background: "rgba(8,12,24,0.97)", backdropFilter: "blur(24px)" }}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-white/8 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center shrink-0 text-lg">
              🎱
            </div>
            <div className="min-w-0">
              <div className="mb-1"><TypeBadge type={item.type} /></div>
              <h2 className="text-base font-bold text-foreground leading-tight truncate">{item.label}</h2>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Pick numbers */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Pick 3–10 numbers
              </p>
              <span className={`text-xs font-semibold tabular-nums transition-colors ${
                selected.length === 0 ? "text-muted-foreground/40" :
                selected.length < 3 ? "text-amber-400" :
                "text-cyan-400"
              }`}>
                {selected.length}/10 selected
              </span>
            </div>

            {/* Selected numbers preview */}
            <div className="rounded-xl border border-white/8 bg-white/3 px-4 py-2.5 mb-3 min-h-[36px] flex items-center">
              {selected.length === 0
                ? <span className="text-xs text-muted-foreground/40">No numbers selected yet</span>
                : <span className="text-xs text-cyan-400 font-semibold tracking-wide">
                    {selected.slice().sort((a, b) => a - b).join(" · ")}
                  </span>
              }
            </div>

            <div className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => {
                const isSelected = selected.includes(n);
                const isDisabled = !isSelected && selected.length >= 10;
                return (
                  <button
                    key={n}
                    onClick={() => !isDisabled && toggle(n)}
                    disabled={isDisabled}
                    className={`aspect-square rounded-lg text-xs font-bold tabular-nums transition-all ${
                      isSelected
                        ? "bg-cyan-500/25 border-2 border-cyan-400/70 text-cyan-300"
                        : isDisabled
                          ? "bg-white/3 border border-white/5 text-muted-foreground/20 cursor-not-allowed"
                          : "bg-white/5 border border-white/8 text-muted-foreground hover:bg-cyan-500/10 hover:border-cyan-500/30 hover:text-cyan-300"
                    }`}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Volatility */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Volatility</p>
            <div className="grid grid-cols-3 gap-2">
              {VOLATILITY_OPTIONS.map(({ value, label, desc, color }) => (
                <button
                  key={value}
                  onClick={() => setVolatility(value)}
                  className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border text-center transition-all ${
                    volatility === value
                      ? color === "green"
                        ? "bg-green-500/15 border-green-500/40 text-green-300"
                        : color === "amber"
                          ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                          : "bg-red-500/15 border-red-500/40 text-red-300"
                      : "bg-white/3 border-white/8 text-muted-foreground hover:bg-white/6"
                  }`}
                >
                  <span className="font-bold text-sm">{label}</span>
                  <span className="text-[10px] opacity-60 leading-tight">{desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2.5">
            <button onClick={onCancel}
              className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-muted-foreground text-sm font-semibold hover:bg-white/8 transition-all">
              Cancel
            </button>
            <button
              onClick={() => canConfirm && onConfirm(selected, volatility)}
              disabled={!canConfirm}
              className="flex-1 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-sm font-bold hover:bg-cyan-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {!canConfirm
                ? selected.length < 3
                  ? `Pick ${3 - selected.length} more`
                  : "Choose volatility"
                : `Redeem · ${item.pointsCost.toLocaleString()} pts`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Shop() {
  const { user, login } = useAuth();
  const { points, refresh: refreshPoints } = usePointsContext();
  const [items, setItems] = useState<ShopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<number | null>(null);
  const [purchased, setPurchased] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [localPoints, setLocalPoints] = useState<number | null>(null);
  const [slotPrompt, setSlotPrompt] = useState<ShopItem | null>(null);
  const [kenoPrompt, setKenoPrompt] = useState<ShopItem | null>(null);
  const [minesPrompt, setMinesPrompt] = useState<ShopItem | null>(null);
  const [myRedemptions, setMyRedemptions] = useState<UserRedemption[]>([]);

  useEffect(() => {
    setLocalPoints(points);
  }, [points]);

  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch("/api/shop/items");
      if (res.ok) setItems(await res.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMyRedemptions = useCallback(async () => {
    try {
      const res = await fetch("/api/shop/my-redemptions", { credentials: "include" });
      if (res.ok) setMyRedemptions(await res.json());
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    if (user) fetchMyRedemptions();
  }, [user, fetchMyRedemptions]);

  const doPurchase = async (item: ShopItem, opts?: { slotName?: string; kenoNumbers?: number[]; kenoVolatility?: string; minesCount?: number; minesGames?: number; minesPicks?: number[] }) => {
    setPurchasing(item.id);
    setError(null);
    try {
      const res = await fetch("/api/shop/redeem", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, ...opts }),
      });
      const data = await res.json() as { error?: string; pointsSpent?: number };
      if (!res.ok) {
        setError(data.error ?? "Purchase failed.");
        setTimeout(() => setError(null), 4000);
      } else {
        setPurchased(item.id);
        if (data.pointsSpent && localPoints !== null) {
          setLocalPoints((p) => (p ?? 0) - data.pointsSpent!);
        }
        void refreshPoints();
        void fetchMyRedemptions();
        setTimeout(() => setPurchased(null), 3000);
      }
    } catch {
      setError("Network error. Please try again.");
      setTimeout(() => setError(null), 4000);
    } finally {
      setPurchasing(null);
    }
  };

  const hasStake = !!user?.stakeUsername;

  const handleBuy = (item: ShopItem) => {
    if (!user) return;
    if (!hasStake) {
      setError("You must connect a Stake username in your profile before redeeming.");
      setTimeout(() => setError(null), 5000);
      return;
    }
    if (localPoints !== null && localPoints < item.pointsCost) {
      setError(`You need ${(item.pointsCost - (localPoints ?? 0)).toLocaleString()} more points to buy this.`);
      setTimeout(() => setError(null), 4000);
      return;
    }
    if (item.type === "slot_call") {
      setSlotPrompt(item);
    } else if (item.type === "keno_call") {
      setKenoPrompt(item);
    } else if (item.type === "mines_game") {
      setMinesPrompt(item);
    } else {
      void doPurchase(item);
    }
  };

  const itemValueDisplay = (item: ShopItem) => {
    if (item.type === "money_tip" || item.type === "bj_hand") {
      return <span className={item.type === "bj_hand" ? "text-red-400" : "text-amber-400"}>${Number(item.value).toFixed(2)}</span>;
    }
    if (item.type === "keno_call") {
      return <span className="text-cyan-400">${Number(item.value).toFixed(2)} keno</span>;
    }
    if (item.type === "mines_game") {
      return <span className="text-orange-400">${Number(item.value).toFixed(2)} mines</span>;
    }
    return <span className="text-purple-400">${Number(item.value).toFixed(2)} spin</span>;
  };

  return (
    <>
      {slotPrompt && (
        <SlotPrompt
          item={slotPrompt}
          onConfirm={(slotName) => {
            setSlotPrompt(null);
            void doPurchase(slotPrompt, { slotName });
          }}
          onCancel={() => setSlotPrompt(null)}
        />
      )}
      {kenoPrompt && (
        <KenoPrompt
          item={kenoPrompt}
          onConfirm={(kenoNumbers, kenoVolatility) => {
            setKenoPrompt(null);
            void doPurchase(kenoPrompt, { kenoNumbers, kenoVolatility });
          }}
          onCancel={() => setKenoPrompt(null)}
        />
      )}
      {minesPrompt && (
        <MinesPrompt
          item={minesPrompt}
          onConfirm={(minesCount, minesGames, minesPicks) => {
            setMinesPrompt(null);
            void doPurchase(minesPrompt, { minesCount, minesGames, minesPicks });
          }}
          onCancel={() => setMinesPrompt(null)}
        />
      )}

      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Header */}
        <div className="flex items-start justify-between mb-10 gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <ShoppingBag className="w-7 h-7 text-primary" />
              <h1 className="text-3xl font-black tracking-tight">Points Shop</h1>
            </div>
            <p className="text-muted-foreground text-sm">
              Spend your chat points on tips and slot calls — earned by watching INVICTUS live.
            </p>
          </div>
          {user && localPoints !== null && (
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/25">
              <Coins className="w-4 h-4 text-primary" />
              <span className="font-bold text-primary tabular-nums">{localPoints.toLocaleString()}</span>
              <span className="text-primary/70 text-sm">pts</span>
            </div>
          )}
        </div>

        {/* How to earn points */}
        <div className="mb-10 rounded-2xl border border-primary/20 bg-primary/[0.04] overflow-hidden">
          <div className="px-5 py-4 border-b border-primary/10 flex items-center gap-2.5">
            <Coins className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-sm text-primary">How to earn points</h2>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <Tv2 className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Watch live</p>
                <p className="text-xs text-muted-foreground mt-0.5">Earn points automatically just by being in the Kick chat while INVICTUS is streaming.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">1 pt per message</p>
                <p className="text-xs text-muted-foreground mt-0.5">Earn <span className="text-primary font-semibold">1 point</span> for every message you send in chat.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Check your balance</p>
                <p className="text-xs text-muted-foreground mt-0.5">Type <span className="font-mono text-primary">!pts</span> in Kick chat to see your current point total at any time.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Not logged in */}
        {!user && (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
              <SiKick className="w-7 h-7 text-primary" />
            </div>
            <h2 className="text-xl font-bold mb-2">Sign in to shop</h2>
            <p className="text-muted-foreground mb-6 text-sm">Log in with Kick to view your balance and make purchases.</p>
            <button
              onClick={login}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#53FC18]/10 border border-[#53FC18]/30 hover:bg-[#53FC18]/20 text-[#53FC18] font-semibold transition-all"
            >
              <LogIn className="w-4 h-4" />
              Login with Kick
            </button>
          </div>
        )}

        {/* No Stake username warning */}
        {user && !hasStake && (
          <div className="mb-6 flex items-start gap-3 px-4 py-4 rounded-xl bg-amber-500/8 border border-amber-500/25">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-amber-400 text-sm font-black">!</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-300">Stake username required</p>
              <p className="text-xs text-amber-400/70 mt-0.5">
                You need to connect your Stake username before you can redeem anything. Open your profile (top right) and add it under <span className="font-semibold text-amber-300">Settings</span>.
              </p>
            </div>
          </div>
        )}

        {/* Items grid */}
        {user && (
          <>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-44 rounded-2xl bg-white/3 border border-white/8 animate-pulse" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-20 text-muted-foreground">
                <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No items in the shop yet. Check back soon!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
                {items.map((item) => {
                  const canAfford = localPoints === null || localPoints >= item.pointsCost;
                  const isBuying = purchasing === item.id;
                  const isBought = purchased === item.id;

                  const BgIcon =
                    item.type === "money_tip" ? DollarSign
                    : item.type === "slot_call" ? Tv2
                    : null;

                  const bgEmoji =
                    item.type === "bj_hand" ? "🃏"
                    : item.type === "keno_call" ? "🎱"
                    : item.type === "mines_game" ? "💣"
                    : null;

                  const accent =
                    item.type === "money_tip" ? { bg: "from-amber-500/[0.12] to-amber-500/[0.04]", border: "border-amber-500/30", glow: "hover:border-amber-500/55 hover:shadow-[0_0_28px_-4px_rgba(245,158,11,0.25)]", btn: "bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25 hover:border-amber-500/60", iconColor: "text-amber-400" }
                    : item.type === "slot_call" ? { bg: "from-purple-500/[0.13] to-purple-500/[0.04]", border: "border-purple-500/30", glow: "hover:border-purple-500/55 hover:shadow-[0_0_28px_-4px_rgba(168,85,247,0.25)]", btn: "bg-purple-500/15 border-purple-500/40 text-purple-300 hover:bg-purple-500/25 hover:border-purple-500/60", iconColor: "text-purple-400" }
                    : item.type === "bj_hand" ? { bg: "from-red-500/[0.12] to-red-500/[0.04]", border: "border-red-500/30", glow: "hover:border-red-500/55 hover:shadow-[0_0_28px_-4px_rgba(239,68,68,0.25)]", btn: "bg-red-500/15 border-red-500/40 text-red-300 hover:bg-red-500/25 hover:border-red-500/60", iconColor: "text-red-400" }
                    : item.type === "keno_call" ? { bg: "from-cyan-500/[0.12] to-cyan-500/[0.04]", border: "border-cyan-500/30", glow: "hover:border-cyan-500/55 hover:shadow-[0_0_28px_-4px_rgba(6,182,212,0.25)]", btn: "bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 hover:border-cyan-500/60", iconColor: "text-cyan-400" }
                    : { bg: "from-orange-500/[0.12] to-orange-500/[0.04]", border: "border-orange-500/30", glow: "hover:border-orange-500/55 hover:shadow-[0_0_28px_-4px_rgba(249,115,22,0.25)]", btn: "bg-orange-500/15 border-orange-500/40 text-orange-300 hover:bg-orange-500/25 hover:border-orange-500/60", iconColor: "text-orange-400" };

                  return (
                    <div
                      key={item.id}
                      className={`relative overflow-hidden rounded-2xl border p-5 flex flex-col gap-4 transition-all bg-gradient-to-br ${accent.bg} ${
                        canAfford
                          ? `${accent.border} ${accent.glow} cursor-pointer`
                          : "border-white/8 opacity-50"
                      }`}
                    >
                      {/* Ghost background icon */}
                      {BgIcon && (
                        <BgIcon className={`absolute -bottom-4 -right-4 w-36 h-36 opacity-[0.10] pointer-events-none select-none ${accent.iconColor}`} />
                      )}
                      {bgEmoji && (
                        <span className="absolute -bottom-3 -right-2 text-[8.5rem] leading-none opacity-[0.13] pointer-events-none select-none">
                          {bgEmoji}
                        </span>
                      )}

                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <TypeBadge type={item.type} />
                          <h3 className="text-base font-bold mt-2.5 leading-tight">{item.label}</h3>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="flex items-center gap-1 justify-end">
                            <Coins className="w-3.5 h-3.5 text-primary" />
                            <span className="font-black text-xl text-primary tabular-nums">
                              {item.pointsCost.toLocaleString()}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground/70">points</p>
                        </div>
                      </div>

                      <p className="text-3xl font-black tracking-tight">
                        {itemValueDisplay(item)}
                      </p>

                      <button
                        onClick={() => handleBuy(item)}
                        disabled={isBuying || isBought || !canAfford || !hasStake}
                        className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 border
                          ${isBought
                            ? "bg-primary/20 border-primary/40 text-primary"
                            : !hasStake
                              ? "bg-white/5 border-white/10 text-muted-foreground/40 cursor-not-allowed"
                              : canAfford
                                ? accent.btn
                                : "bg-white/5 border-white/10 text-muted-foreground/40 cursor-not-allowed"
                          }`}
                      >
                        {isBuying ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Purchasing…</>
                        ) : isBought ? (
                          <><CheckCircle className="w-4 h-4" /> Purchased! Pending review</>
                        ) : !hasStake ? (
                          <>Connect Stake username to redeem</>
                        ) : canAfford ? (
                          <>Redeem for {item.pointsCost.toLocaleString()} pts</>
                        ) : (
                          <>Need {(item.pointsCost - (localPoints ?? 0)).toLocaleString()} more pts</>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Purchase History */}
            {myRedemptions.length > 0 && (
              <div className="mt-12 max-w-4xl mx-auto">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                  <h2 className="text-lg font-bold">Purchase History</h2>
                </div>
                <div className="rounded-2xl border border-white/8 overflow-hidden">
                  {myRedemptions.map((r, i) => {
                    const fmt = (iso: string) =>
                      new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
                    return (
                      <div key={r.id} className={`flex items-start gap-3 px-4 py-3.5 ${i !== myRedemptions.length - 1 ? "border-b border-white/5" : ""}`}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <TypeBadge type={r.itemType} />
                            <span className="text-sm font-semibold text-foreground truncate">{r.itemLabel}</span>
                          </div>
                          {r.slotName && (
                            <p className="text-xs text-purple-300 mt-1">{r.slotName}</p>
                          )}
                          {r.kenoNumbers && (() => {
                            const nums: number[] = JSON.parse(r.kenoNumbers);
                            return (
                              <div className="flex flex-wrap gap-0.5 mt-1">
                                {nums.map((n) => (
                                  <span key={n} className="w-5 h-5 rounded flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tabular-nums">{n}</span>
                                ))}
                                {r.kenoVolatility && (
                                  <span className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                    r.kenoVolatility === "high" ? "bg-red-500/15 text-red-400" :
                                    r.kenoVolatility === "medium" ? "bg-amber-500/15 text-amber-400" :
                                    "bg-green-500/15 text-green-400"
                                  }`}>{r.kenoVolatility}</span>
                                )}
                              </div>
                            );
                          })()}
                          {r.minesCount != null && (
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {r.minesPicks && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/15 text-cyan-400">
                                  💎 {JSON.parse(r.minesPicks).length} picks
                                </span>
                              )}
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-500/15 text-orange-400">💣 {r.minesCount} bombs</span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-white/8 text-muted-foreground">{r.minesGames} games</span>
                              {r.minesGames && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/15 text-green-400">
                                  ${(Number(r.itemValue) / r.minesGames).toFixed(2)}/game
                                </span>
                              )}
                            </div>
                          )}
                          <p className="text-[11px] text-muted-foreground/50 mt-1">{fmt(r.createdAt)}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-sm font-bold text-foreground">${Number(r.itemValue).toFixed(2)}</span>
                          {r.status === "pending" && (
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                              <Clock className="w-2.5 h-2.5" />Pending
                            </span>
                          )}
                          {r.status === "completed" && (
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-green-400 bg-green-500/10 px-1.5 py-0.5 rounded border border-green-500/20">
                              <Check className="w-2.5 h-2.5" />Done
                            </span>
                          )}
                          {r.status === "declined" && (
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded border border-red-500/20">
                              <XCircle className="w-2.5 h-2.5" />Declined
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
