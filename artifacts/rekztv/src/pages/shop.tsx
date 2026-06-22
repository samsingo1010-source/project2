import { useState, useEffect, useCallback } from "react";
import { ShoppingBag, Coins, DollarSign, Tv2, CheckCircle, Loader2, LogIn, X, MessageSquare } from "lucide-react";
import { SiKick } from "react-icons/si";
import { useAuth } from "@/hooks/use-auth";
import { usePointsContext } from "@/context/points-context";

interface ShopItem {
  id: number;
  type: "money_tip" | "slot_call";
  label: string;
  value: string;
  pointsCost: number;
  active: boolean;
}

function TypeBadge({ type }: { type: ShopItem["type"] }) {
  return type === "money_tip" ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
      <DollarSign className="w-3 h-3" /> Money Tip
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold">
      <Tv2 className="w-3 h-3" /> Slot Call
    </span>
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
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/75 backdrop-blur-md">
      {/* Close */}
      <button
        onClick={onCancel}
        className="absolute top-5 right-5 p-2 rounded-xl hover:bg-white/8 text-muted-foreground hover:text-foreground transition-all"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Content */}
      <div className="w-full max-w-lg px-6 flex flex-col items-center gap-6 text-center">
        <div className="space-y-2">
          <TypeBadge type={item.type} />
          <h2 className="text-2xl font-black mt-3">{item.label}</h2>
          <p className="text-muted-foreground">Which slot would you like called?</p>
        </div>

        <input
          autoFocus
          value={slotName}
          onChange={(e) => setSlotName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && slotName.trim()) onConfirm(slotName.trim());
            if (e.key === "Escape") onCancel();
          }}
          placeholder="e.g. Book of Dead, Gates of Olympus…"
          className="w-full px-5 py-4 rounded-2xl bg-white/6 border border-purple-500/30 focus:border-purple-500/70 focus:bg-purple-500/5 outline-none text-lg text-center text-foreground placeholder:text-muted-foreground/40 transition-all shadow-lg shadow-purple-900/20"
        />

        <div className="flex gap-3 w-full">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl bg-white/5 border border-white/10 text-muted-foreground font-semibold hover:bg-white/8 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={() => slotName.trim() && onConfirm(slotName.trim())}
            disabled={!slotName.trim()}
            className="flex-1 py-3 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300 font-bold hover:bg-purple-500/30 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Redeem · {item.pointsCost.toLocaleString()} pts
          </button>
        </div>
      </div>
    </div>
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

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const doPurchase = async (item: ShopItem, slotName?: string) => {
    setPurchasing(item.id);
    setError(null);
    try {
      const res = await fetch("/api/shop/redeem", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, slotName }),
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
    } else {
      void doPurchase(item);
    }
  };

  return (
    <>
      {slotPrompt && (
        <SlotPrompt
          item={slotPrompt}
          onConfirm={(slotName) => {
            setSlotPrompt(null);
            void doPurchase(slotPrompt, slotName);
          }}
          onCancel={() => setSlotPrompt(null)}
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
              Spend your chat points on tips and slot calls — earned by watching rekztv live.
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
                <p className="text-xs text-muted-foreground mt-0.5">Earn points automatically just by being in the Kick chat while rekztv is streaming.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">5 pts every 5 min</p>
                <p className="text-xs text-muted-foreground mt-0.5">Points are awarded every 5 minutes — that's <span className="text-primary font-semibold">60 pts/hour</span> for watching.</p>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {items.map((item) => {
                  const canAfford = localPoints === null || localPoints >= item.pointsCost;
                  const isBuying = purchasing === item.id;
                  const isBought = purchased === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`relative rounded-2xl border p-5 flex flex-col gap-4 transition-all ${
                        canAfford
                          ? "border-white/10 bg-white/3 hover:border-white/20 hover:bg-white/5"
                          : "border-white/5 bg-white/[0.015] opacity-60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <TypeBadge type={item.type} />
                          <h3 className="text-base font-bold mt-2 truncate">{item.label}</h3>
                          <p className="text-2xl font-black mt-1 text-foreground">
                            {item.type === "money_tip" ? (
                              <span className="text-amber-400">${Number(item.value).toFixed(2)}</span>
                            ) : (
                              <span className="text-purple-400">${Number(item.value).toFixed(2)} spin</span>
                            )}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="flex items-center gap-1 justify-end">
                            <Coins className="w-3.5 h-3.5 text-primary" />
                            <span className="font-black text-lg text-primary tabular-nums">
                              {item.pointsCost.toLocaleString()}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">points</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleBuy(item)}
                        disabled={isBuying || isBought || !canAfford || !hasStake}
                        className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2
                          ${isBought
                            ? "bg-primary/20 border border-primary/40 text-primary"
                            : !hasStake
                              ? "bg-amber-500/5 border border-amber-500/20 text-amber-500/40 cursor-not-allowed"
                              : canAfford
                                ? "bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 hover:border-primary/50"
                                : "bg-white/5 border border-white/10 text-muted-foreground/40 cursor-not-allowed"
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
          </>
        )}
      </div>
    </>
  );
}
