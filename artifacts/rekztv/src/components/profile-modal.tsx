import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { SiKick, SiDiscord } from "react-icons/si";
import { Home, Link2, Copy, Check, ExternalLink } from "lucide-react";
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
];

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
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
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
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Use code <strong className="text-amber-400">rekztv</strong> on Stake to join the leaderboard</p>
          </div>
          <a
            href="https://stake.com/?c=rekztv"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/25 transition-all shrink-0"
          >
            <img src={stakeLogo} alt="Stake" className="h-3" />
            <ExternalLink className="w-3 h-3 text-amber-400" />
          </a>
        </div>
      </div>
    </div>
  );
}

function ConnectionCard({
  icon,
  name,
  description,
  connected,
  connectedLabel,
  href,
  color,
}: {
  icon: React.ReactNode;
  name: string;
  description: string;
  connected: boolean;
  connectedLabel?: string;
  href?: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/3 p-4 flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground">{name}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {connected ? (
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#53FC18]/10 border border-[#53FC18]/30 text-[#53FC18] text-xs font-semibold shrink-0">
          <Check className="w-3 h-3" />
          {connectedLabel ?? "Connected"}
        </div>
      ) : href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-muted-foreground hover:text-foreground text-xs font-semibold transition-all shrink-0"
        >
          <ExternalLink className="w-3 h-3" />
          Link
        </a>
      ) : null}
    </div>
  );
}

function ConnectionsTab({ user }: { user: KickUser }) {
  return (
    <div className="space-y-3">
      <ConnectionCard
        icon={<SiKick className="w-5 h-5 text-[#53FC18]" />}
        name="Kick"
        description="Your Kick account is linked"
        connected
        connectedLabel={user.username}
        color="bg-[#53FC18]/10"
      />
      <ConnectionCard
        icon={<SiDiscord className="w-5 h-5 text-[#5865F2]" />}
        name="Discord"
        description="Join the community server"
        connected={false}
        href="https://discord.gg/GGE2bxRkCB"
        color="bg-[#5865F2]/10"
      />
      <ConnectionCard
        icon={<img src={stakeLogo} alt="Stake" className="h-4 opacity-80" />}
        name="Stake"
        description="Sign up with code rekztv"
        connected={false}
        href="https://stake.com/?c=rekztv"
        color="bg-amber-500/10"
      />
    </div>
  );
}

export default function ProfileModal({ open, onClose, user }: ProfileModalProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "connections">("overview");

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

        {/* Body: sidebar + content */}
        <div className="flex min-h-[340px]">
          {/* Sidebar */}
          <nav className="w-44 shrink-0 border-r border-white/8 p-3 flex flex-col gap-1">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as "overview" | "connections")}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left w-full
                  ${activeTab === id
                    ? "bg-[#53FC18]/10 text-[#53FC18] border border-[#53FC18]/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="flex-1 p-5 overflow-y-auto">
            {activeTab === "overview" && <OverviewTab user={user} />}
            {activeTab === "connections" && <ConnectionsTab user={user} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
