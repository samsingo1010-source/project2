import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SiKick } from "react-icons/si";
import { Home, Link2, Copy, Check } from "lucide-react";
import type { KickUser } from "@/hooks/use-auth";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: KickUser;
}

const NAV = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "connections", label: "Connections", icon: Link2 },
] as const;

type Tab = "overview" | "connections";

function Avatar({ user }: { user: KickUser }) {
  return user.profilePic ? (
    <img
      src={user.profilePic}
      alt={user.username}
      className="w-16 h-16 rounded-full object-cover border-2 border-[#53FC18]/50 shadow-lg shadow-[#53FC18]/10"
    />
  ) : (
    <div className="w-16 h-16 rounded-full bg-[#53FC18]/15 border-2 border-[#53FC18]/40 flex items-center justify-center">
      <SiKick className="w-7 h-7 text-[#53FC18]" />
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
              <span className="text-sm font-semibold text-foreground">{user.username}</span>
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
        <h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Stake Referral</h3>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="text-sm text-muted-foreground">
            Sign up on Stake with code{" "}
            <a
              href="https://stake.com/?c=rekztv"
              target="_blank"
              rel="noreferrer"
              className="text-amber-400 font-bold hover:text-amber-300 transition-colors"
            >
              rekztv
            </a>{" "}
            to join the monthly leaderboard.
          </p>
        </div>
      </div>
    </div>
  );
}

const STAKE_KEY = "rekztv_stake_username";

function ConnectionsTab({ user }: { user: KickUser }) {
  const [stakeInput, setStakeInput] = useState(() => localStorage.getItem(STAKE_KEY) ?? "");
  const [savedStake, setSavedStake] = useState(() => localStorage.getItem(STAKE_KEY) ?? "");
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isDirty = stakeInput !== savedStake;

  const handleSave = () => {
    const trimmed = stakeInput.trim();
    localStorage.setItem(STAKE_KEY, trimmed);
    setSavedStake(trimmed);
    setStakeInput(trimmed);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") {
      setStakeInput(savedStake);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="space-y-3">
      {/* Kick — read only */}
      <div className="rounded-xl border border-white/8 bg-white/3 p-4 flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-[#53FC18]/10 flex items-center justify-center shrink-0">
          <SiKick className="w-5 h-5 text-[#53FC18]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Kick</p>
          <p className="text-xs text-muted-foreground">Your Kick account is linked</p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#53FC18]/10 border border-[#53FC18]/25 text-[#53FC18] text-xs font-semibold shrink-0">
          <Check className="w-3 h-3" />
          {user.username}
        </div>
      </div>

      {/* Stake — editable */}
      <div className="rounded-xl border border-white/8 bg-white/3 p-4 flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
          <img src={stakeLogo} alt="Stake" className="h-4 opacity-80" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground mb-0.5">Stake</p>
          <p className="text-xs text-muted-foreground">Enter your Stake username</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={inputRef}
            value={stakeInput}
            onChange={(e) => setStakeInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="username"
            className="w-32 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 focus:border-amber-500/50 focus:bg-amber-500/5 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 transition-all"
          />
          <button
            onClick={handleSave}
            disabled={!isDirty && !saved}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all shrink-0
              ${saved
                ? "bg-[#53FC18]/15 border border-[#53FC18]/40 text-[#53FC18]"
                : isDirty
                  ? "bg-amber-500/15 border border-amber-500/40 text-amber-400 hover:bg-amber-500/25"
                  : "bg-white/5 border border-white/10 text-muted-foreground/30 cursor-not-allowed"
              }`}
            title={saved ? "Saved!" : "Save"}
          >
            <Check className="w-4 h-4" />
          </button>
        </div>
      </div>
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
      {tab === "overview" ? <OverviewTab user={user} /> : <ConnectionsTab user={user} />}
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
        className="max-w-2xl p-0 overflow-hidden border border-white/10 gap-0"
        style={{ background: "rgba(8,12,24,0.97)", backdropFilter: "blur(24px)" }}
      >
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-white/8">
          <p className="text-xs text-muted-foreground mb-3">
            Hello, <span className="text-[#53FC18] font-semibold">{user.username}</span>!
          </p>
          <div className="flex items-center gap-4">
            <Avatar user={user} />
            <div>
              <h2 className="text-xl font-black text-foreground">{user.username}</h2>
              <div className="flex items-center gap-1.5 mt-1">
                <SiKick className="w-3.5 h-3.5 text-[#53FC18]" />
                <span className="text-xs text-muted-foreground">Kick Account</span>
                <span className="text-xs text-muted-foreground/40">·</span>
                <span className="text-xs text-muted-foreground font-mono">ID #{String(user.id)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex min-h-[320px]">
          {/* Sidebar */}
          <nav className="w-44 shrink-0 border-r border-white/8 p-3 flex flex-col gap-1">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left w-full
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
          <div className="flex-1 p-5 overflow-y-auto">
            <TabContent tab={activeTab} user={user} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
