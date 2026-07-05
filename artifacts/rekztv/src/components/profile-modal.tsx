import { useState, useEffect, useRef, type ComponentType } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SiKick, SiX } from "react-icons/si";
import { Home, Link2, Copy, Check, ShoppingBag, Clock, XCircle, DollarSign, Tv2, Coins, ChevronDown } from "lucide-react";
import type { KickUser } from "@/hooks/use-auth";
import { usePointsContext } from "@/context/points-context";
import logoSrc from "@assets/fd70e1c3-2994-4a3e-880a-80b4d4fc3c7c-fullsize_1783247806320.webp";
import { proxyImage } from "@/lib/proxy-image";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: KickUser;
}

const NAV = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "connections", label: "Connections", icon: Link2 },
  { id: "purchases", label: "Purchases", icon: ShoppingBag },
] as const;

type Tab = "overview" | "connections" | "purchases";

function Avatar({ user }: { user: KickUser }) {
  return user.profilePic ? (
    <img
      src={proxyImage(user.profilePic) ?? user.profilePic}
      alt={user.username}
      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-[#53FC18]/50 shadow-lg shadow-[#53FC18]/10"
    />
  ) : (
    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#53FC18]/15 border-2 border-[#53FC18]/40 flex items-center justify-center">
      <SiKick className="w-6 h-6 sm:w-7 sm:h-7 text-[#53FC18]" />
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="p-1.5 rounded hover:bg-white/10 text-muted-foreground hover:text-foreground transition-all"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-[#53FC18]" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function OverviewTab({ user }: { user: KickUser }) {
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Account Info</h3>
        <div className="rounded-xl border border-white/8 bg-white/3 divide-y divide-white/5">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-muted-foreground">Username</span>
            <div className="flex items-center gap-1">
              <span className="text-sm font-semibold text-foreground truncate max-w-[140px]">{user.username}</span>
              <CopyButton value={user.username} />
            </div>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-muted-foreground">Kick ID</span>
            <div className="flex items-center gap-1">
              <span className="text-sm font-mono text-muted-foreground">#{String(user.id)}</span>
              <CopyButton value={String(user.id)} />
            </div>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-sm text-muted-foreground">Platform</span>
            <div className="flex items-center gap-1.5">
              <SiKick className="w-3.5 h-3.5 text-[#53FC18]" />
              <span className="text-sm font-medium text-[#53FC18]">Kick</span>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Gamba Referral</h3>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="text-sm text-muted-foreground">
            Sign up on Gamba with code{" "}
            <a
              href="https://gamba.com/?c=VinnyVH"
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 font-bold hover:text-amber-300 transition-colors"
            >
              VinnyVH
            </a>{" "}
            to join the monthly leaderboard.
          </p>
        </div>
      </div>
    </div>
  );
}

function ConnectionsTab({ user }: { user: KickUser }) {
  const [stakeInput, setStakeInput] = useState("");
  const [savedStake, setSavedStake] = useState("");
  const [savedStakeFlag, setSavedStakeFlag] = useState(false);
  const [savingStake, setSavingStake] = useState(false);

  const [xInput, setXInput] = useState("");
  const [savedX, setSavedX] = useState("");
  const [savedXFlag, setSavedXFlag] = useState(false);
  const [savingX, setSavingX] = useState(false);

  const stakeRef = useRef<HTMLInputElement>(null);
  const xRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/user/me", { credentials: "include" })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.stakeUsername) { setStakeInput(data.stakeUsername); setSavedStake(data.stakeUsername); }
        if (data?.xUsername) { setXInput(data.xUsername); setSavedX(data.xUsername); }
      })
      .catch(() => {});
  }, [user.id]);

  const saveField = async (
    endpoint: string,
    body: Record<string, string | null>,
    onSuccess: (val: string) => void,
    setSaving: (v: boolean) => void,
    setSavedFlag: (v: boolean) => void,
  ) => {
    setSaving(true);
    try {
      const res = await fetch(endpoint, {
        method: "PUT", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const val = Object.values(body)[0] ?? "";
        onSuccess(val);
        setSavedFlag(true);
        setTimeout(() => setSavedFlag(false), 2000);
      }
    } catch { /* ignore */ } finally { setSaving(false); }
  };

  const handleSaveStake = () => {
    const trimmed = stakeInput.trim();
    saveField("/api/user/stake", { stakeUsername: trimmed || "" },
      (v) => { setSavedStake(v); setStakeInput(v); },
      setSavingStake, setSavedStakeFlag);
  };

  const handleSaveX = () => {
    let trimmed = xInput.trim();
    if (trimmed.startsWith("@")) trimmed = trimmed.slice(1);
    saveField("/api/user/x", { xUsername: trimmed || "" },
      (v) => { setSavedX(v); setXInput(v); },
      setSavingX, setSavedXFlag);
  };

  const SaveBtn = ({ dirty, saved, saving, onClick }: { dirty: boolean; saved: boolean; saving: boolean; onClick: () => void }) => (
    <button onClick={onClick} disabled={(!dirty && !saved) || saving}
      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all shrink-0
        ${saved ? "bg-[#53FC18]/15 border border-[#53FC18]/40 text-[#53FC18]"
          : dirty ? "bg-primary/15 border border-primary/40 text-primary hover:bg-primary/25"
          : "bg-white/5 border border-white/10 text-muted-foreground/30 cursor-not-allowed"}`}
    >
      <Check className="w-4 h-4" />
    </button>
  );

  return (
    <div className="space-y-3">
      {/* Kick — read only */}
      <div className="rounded-xl border border-white/8 bg-white/3 p-4 flex items-center gap-3 sm:gap-4">
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#53FC18]/10 flex items-center justify-center shrink-0">
          <SiKick className="w-5 h-5 text-[#53FC18]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Kick</p>
          <p className="text-xs text-muted-foreground">Your Kick account is linked</p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#53FC18]/10 border border-[#53FC18]/25 text-[#53FC18] text-xs font-semibold shrink-0 max-w-[120px] overflow-hidden">
          <Check className="w-3 h-3 shrink-0" />
          <span className="truncate">{user.username}</span>
        </div>
      </div>

      {/* Stake — editable */}
      <div className="rounded-xl border border-white/8 bg-white/3 p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
            <img src={logoSrc} alt="Gamba" className="h-6 w-6 rounded-full opacity-80" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Gamba</p>
            <p className="text-xs text-muted-foreground">Enter your Gamba username</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:ml-auto">
          <input
            ref={stakeRef}
            value={stakeInput}
            onChange={(e) => setStakeInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSaveStake(); if (e.key === "Escape") { setStakeInput(savedStake); stakeRef.current?.blur(); } }}
            placeholder="username"
            className="flex-1 sm:w-32 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 focus:border-amber-500/50 focus:bg-amber-500/5 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 transition-all min-w-0"
          />
          <SaveBtn dirty={stakeInput !== savedStake} saved={savedStakeFlag} saving={savingStake} onClick={handleSaveStake} />
        </div>
      </div>

      {/* X / Twitter — editable */}
      <div className="rounded-xl border border-white/8 bg-white/3 p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-sky-500/10 flex items-center justify-center shrink-0">
            <SiX className="w-4 h-4 text-sky-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">X / Twitter</p>
            <p className="text-xs text-muted-foreground">Enter your X username</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:ml-auto">
          <span className="text-muted-foreground/50 text-sm">@</span>
          <input
            ref={xRef}
            value={xInput}
            onChange={(e) => setXInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSaveX(); if (e.key === "Escape") { setXInput(savedX); xRef.current?.blur(); } }}
            placeholder="username"
            className="flex-1 sm:w-32 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 focus:border-sky-500/50 focus:bg-sky-500/5 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 transition-all min-w-0"
          />
          <SaveBtn dirty={xInput !== savedX} saved={savedXFlag} saving={savingX} onClick={handleSaveX} />
        </div>
      </div>
    </div>
  );
}

interface MyRedemption {
  id: number;
  status: "pending" | "completed" | "declined";
  slotName: string | null;
  kenoNumbers: string | null;
  kenoVolatility: string | null;
  stakeUsername: string | null;
  payoutAmount: string | null;
  createdAt: string;
  itemLabel: string;
  itemType: "money_tip" | "slot_call" | "bj_hand" | "keno_call";
  itemValue: string;
  itemPointsCost: number;
}

function StatusBadge({ status }: { status: MyRedemption["status"] }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-xs font-semibold">
        <Check className="w-3 h-3" /> Completed
      </span>
    );
  }
  if (status === "declined") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">
        <XCircle className="w-3 h-3" /> Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
      <Clock className="w-3 h-3" /> Pending
    </span>
  );
}

function ItemIcon({ type }: { type: MyRedemption["itemType"] }) {
  if (type === "money_tip") return (
    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-amber-500/10">
      <DollarSign className="w-4 h-4 text-amber-400" />
    </div>
  );
  if (type === "bj_hand") return (
    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-red-500/10 text-base leading-none">
      🃏
    </div>
  );
  if (type === "keno_call") return (
    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-cyan-500/10 text-base leading-none">
      🎱
    </div>
  );
  return (
    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 bg-purple-500/10">
      <Tv2 className="w-4 h-4 text-purple-400" />
    </div>
  );
}

function RedemptionRow({ r }: { r: MyRedemption }) {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const kenoNums: number[] | null = r.kenoNumbers
    ? (JSON.parse(r.kenoNumbers) as number[]).slice().sort((a, b) => a - b)
    : null;
  const volatilityStyle = r.kenoVolatility === "high"
    ? "bg-red-500/15 border-red-500/30 text-red-400"
    : r.kenoVolatility === "medium"
    ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
    : "bg-green-500/15 border-green-500/30 text-green-400";

  return (
    <div className={`rounded-xl border px-4 py-3 flex flex-col gap-2 ${
      r.status === "declined" ? "border-red-500/15 bg-red-500/[0.04]" : "border-white/8 bg-white/3"
    }`}>
      {/* Top row: icon + label + status */}
      <div className="flex items-start gap-3">
        <ItemIcon type={r.itemType} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{r.itemLabel}</p>
              {r.slotName && (
                <p className="text-xs text-purple-300 mt-0.5">🎰 {r.slotName}</p>
              )}
              {r.status === "completed" && r.payoutAmount !== null && r.itemType === "bj_hand" && (
                Number(r.payoutAmount) >= 1
                  ? <p className="text-xs text-green-400 font-bold mt-0.5">🃏 Won!</p>
                  : <p className="text-xs text-red-400 font-semibold mt-0.5">🃏 Lost</p>
              )}
              {r.status === "completed" && r.payoutAmount && r.itemType !== "bj_hand" && (
                <p className="text-xs text-green-400 font-semibold mt-0.5">💰 Paid out: ${Number(r.payoutAmount).toFixed(2)}</p>
              )}
              <p className="text-xs text-muted-foreground mt-0.5">{fmt(r.createdAt)}</p>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <StatusBadge status={r.status} />
              <span className="flex items-center gap-1 text-xs text-primary font-semibold">
                <Coins className="w-3 h-3" />{r.itemPointsCost.toLocaleString()} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Keno numbers — full-width below */}
      {kenoNums && (
        <div className="ml-11 pt-2 border-t border-white/6 space-y-1.5">
          <div className="flex flex-wrap gap-1">
            {kenoNums.map((n) => (
              <span key={n}
                className="w-6 h-6 rounded flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tabular-nums">
                {n}
              </span>
            ))}
          </div>
          {r.kenoVolatility && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${volatilityStyle}`}>
              {r.kenoVolatility} volatility
            </span>
          )}
        </div>
      )}

      {r.status === "declined" && (
        <p className="text-xs text-red-400/70 ml-11">Points have been refunded to your account.</p>
      )}
    </div>
  );
}

function PurchasesTab() {
  const [redemptions, setRedemptions] = useState<MyRedemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsedPending, setCollapsedPending] = useState(false);
  const [collapsedCompleted, setCollapsedCompleted] = useState(false);
  const [collapsedDeclined, setCollapsedDeclined] = useState(false);
  const { refresh: refreshPoints } = usePointsContext();

  useEffect(() => {
    fetch("/api/shop/my-redemptions", { credentials: "include" })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => {
        setRedemptions(data as MyRedemption[]);
        void refreshPoints();
      })
      .catch(() => setRedemptions([]))
      .finally(() => setLoading(false));
  }, [refreshPoints]);

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-xl bg-white/3 border border-white/8 animate-pulse" />
        ))}
      </div>
    );
  }

  if (redemptions.length === 0) {
    return (
      <div className="text-center py-10">
        <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">No purchases yet.</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Spend your points in the shop!</p>
      </div>
    );
  }

  const pending = redemptions.filter((r) => r.status === "pending");
  const completed = redemptions.filter((r) => r.status === "completed");
  const declined = redemptions.filter((r) => r.status === "declined");

  type SectionHeaderProps = { label: string; count: number; color: string; icon: ComponentType<{ className?: string }>; collapsed: boolean; onToggle: () => void; };
  const SectionHeader = ({ label, count, color, icon: Icon, collapsed, onToggle }: SectionHeaderProps) => (
    <button onClick={onToggle} className="w-full flex items-center gap-1.5 py-1 text-left">
      <Icon className={`w-3.5 h-3.5 ${color}`} />
      <span className={`text-xs font-semibold uppercase tracking-widest ${color} flex-1`}>{label} ({count})</span>
      <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground/50 transition-transform duration-200 ${collapsed ? "-rotate-90" : ""}`} />
    </button>
  );

  return (
    <div className="max-h-[340px] overflow-y-auto pr-1 space-y-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
      {pending.length > 0 && (
        <div className="space-y-2">
          <div className="sticky top-0 bg-[#0d1224] py-1 z-10">
            <SectionHeader label="Pending" count={pending.length} color="text-amber-400/80" icon={Clock} collapsed={collapsedPending} onToggle={() => setCollapsedPending((v) => !v)} />
          </div>
          {!collapsedPending && pending.map((r) => <RedemptionRow key={r.id} r={r} />)}
        </div>
      )}

      {completed.length > 0 && (
        <div className="space-y-2">
          <div className="sticky top-0 bg-[#0d1224] py-1 z-10">
            <SectionHeader label="Completed" count={completed.length} color="text-green-400/80" icon={Check} collapsed={collapsedCompleted} onToggle={() => setCollapsedCompleted((v) => !v)} />
          </div>
          {!collapsedCompleted && completed.map((r) => <RedemptionRow key={r.id} r={r} />)}
        </div>
      )}

      {declined.length > 0 && (
        <div className="space-y-2">
          <div className="sticky top-0 bg-[#0d1224] py-1 z-10">
            <SectionHeader label="Declined" count={declined.length} color="text-red-400/80" icon={XCircle} collapsed={collapsedDeclined} onToggle={() => setCollapsedDeclined((v) => !v)} />
          </div>
          {!collapsedDeclined && declined.map((r) => <RedemptionRow key={r.id} r={r} />)}
        </div>
      )}
    </div>
  );
}

function TabContent({ tab, user }: { tab: Tab; user: KickUser }) {
  const keyRef = useRef(0);
  const prevTab = useRef(tab);

  if (prevTab.current !== tab) {
    prevTab.current = tab;
    keyRef.current += 1;
  }

  return (
    <div key={keyRef.current} className="page-enter">
      {tab === "overview" && <OverviewTab user={user} />}
      {tab === "connections" && <ConnectionsTab user={user} />}
      {tab === "purchases" && <PurchasesTab />}
    </div>
  );
}

export default function ProfileModal({ open, onClose, user }: ProfileModalProps) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  useEffect(() => {
    if (!open) setActiveTab("overview");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="max-w-2xl w-[calc(100vw-2rem)] sm:w-full p-0 overflow-hidden border border-white/10 gap-0 max-h-[90vh] flex flex-col"
        style={{ background: "rgba(8,12,24,0.97)", backdropFilter: "blur(24px)" }}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-4 border-b border-white/8 shrink-0">
          <p className="text-xs text-muted-foreground mb-3">
            Hello, <span className="text-[#53FC18] font-semibold">{user.username}</span>!
          </p>
          <div className="flex items-center gap-3 sm:gap-4">
            <Avatar user={user} />
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-foreground truncate">{user.username}</h2>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <SiKick className="w-3.5 h-3.5 text-[#53FC18] shrink-0" />
                <span className="text-xs text-muted-foreground">Kick Account</span>
                <span className="text-xs text-muted-foreground/40">·</span>
                <span className="text-xs text-muted-foreground font-mono">ID #{String(user.id)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col sm:flex-row flex-1 min-h-0">
          {/* Nav */}
          <nav className="shrink-0 border-b sm:border-b-0 sm:border-r border-white/8 p-2 sm:p-3 flex flex-row sm:flex-col gap-1 sm:w-44 overflow-x-auto">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 sm:gap-2.5 px-3 py-2 sm:py-2.5 rounded-lg text-sm font-medium transition-all text-left whitespace-nowrap
                  ${activeTab === id
                    ? "bg-[#53FC18]/10 text-[#53FC18] border border-[#53FC18]/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5 border border-transparent"
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="flex-1 p-4 sm:p-5 overflow-y-auto">
            <TabContent tab={activeTab} user={user} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
