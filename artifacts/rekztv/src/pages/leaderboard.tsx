import { useState, useEffect } from "react";
import { useListLeaderboard, useGetLeaderboardStats } from "@workspace/api-client-react";
import { Trophy, Users, Clock, Crown, Medal, History, Zap } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

// ── Stake brand palette ──────────────────────────────────────────────────────
const G = {
  bg:       "#0F212E",
  panel:    "#182B3A",
  panel2:   "#1E3547",
  border:   "rgba(20,117,225,0.15)",
  borderHi: "rgba(20,117,225,0.40)",
  mint:     "#1475E1",
  mintDim:  "rgba(20,117,225,0.65)",
  mintGlow: "rgba(20,117,225,0.18)",
  mintFaint:"rgba(20,117,225,0.07)",
  text:     "#E8EDF5",
  muted:    "#7C93A8",
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

function useCountdown(endDate?: string) {
  const [t, setT] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  useEffect(() => {
    const tick = () => {
      const end = endDate
        ? new Date(endDate)
        : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
      const diff = Math.max(0, end.getTime() - Date.now());
      setT({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endDate]);
  return t;
}

const PODIUM_CONFIG = {
  1: {
    label: "1st Place",
    medalColor: G.mint,
    borderColor: G.borderHi,
    glowColor: G.mintGlow,
    topBar: G.mint,
    height: "pt-14",
    order: "order-1 md:order-2",
  },
  2: {
    label: "2nd Place",
    medalColor: G.mintDim,
    borderColor: "rgba(20,117,225,0.25)",
    glowColor: "rgba(20,117,225,0.11)",
    topBar: G.mintDim,
    height: "pt-10",
    order: "order-2 md:order-1",
  },
  3: {
    label: "3rd Place",
    medalColor: G.mint,
    borderColor: G.border,
    glowColor: G.mintFaint,
    topBar: G.mintDim,
    height: "pt-10",
    order: "order-3 md:order-3",
  },
} as const;

function Avatar({ url, username, size = 48 }: { url?: string | null; username: string; size?: number }) {
  const [errored, setErrored] = useState(false);
  if (url && !errored) {
    return (
      <img
        src={url}
        alt={username}
        width={size}
        height={size}
        onError={() => setErrored(true)}
        style={{ width: size, height: size, objectFit: "cover", borderRadius: "50%" }}
      />
    );
  }
  // Fallback: initials
  const initials = username.slice(0, 2).toUpperCase();
  return (
    <div
      style={{
        width: size, height: size, borderRadius: "50%",
        background: "rgba(20,117,225,0.15)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: size * 0.35, fontWeight: 700, color: G.mint,
      }}
    >
      {initials}
    </div>
  );
}

function LaurelWreath({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} fill="none" stroke={color} strokeWidth="2.5">
      <path d="M 100,190 C 40,190 15,130 15,80 C 15,40 35,20 80,15" strokeLinecap="round" />
      <path d="M 100,190 C 160,190 185,130 185,80 C 185,40 165,20 120,15" strokeLinecap="round" />
      <path d="M 18,140 C 40,130 50,140 45,155 C 35,160 18,150 18,140 Z" fill={color} stroke="none" />
      <path d="M 15,100 C 40,90 50,100 45,115 C 35,120 15,110 15,100 Z" fill={color} stroke="none" />
      <path d="M 18,60 C 45,50 55,60 50,75 C 40,80 18,70 18,60 Z" fill={color} stroke="none" />
      <path d="M 30,25 C 60,15 70,25 60,40 C 50,45 30,35 30,25 Z" fill={color} stroke="none" />
      <path d="M 182,140 C 160,130 150,140 155,155 C 165,160 182,150 182,140 Z" fill={color} stroke="none" />
      <path d="M 185,100 C 160,90 150,100 155,115 C 165,120 185,110 185,100 Z" fill={color} stroke="none" />
      <path d="M 182,60 C 155,50 145,60 150,75 C 160,80 182,70 182,60 Z" fill={color} stroke="none" />
      <path d="M 170,25 C 140,15 130,25 140,40 C 150,45 170,35 170,25 Z" fill={color} stroke="none" />
    </svg>
  );
}

function PodiumCard({
  entry,
  position,
}: {
  entry: { username: string; wagered: number; prize: number; avatarUrl?: string | null };
  position: 1 | 2 | 3;
}) {
  const cfg = PODIUM_CONFIG[position];

  return (
    <div className={`relative pt-6 ${cfg.order}`} data-testid={`card-podium-${position}`}>
      {/* Floating avatar */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-20 h-20 rounded-full"
        style={{ background: G.panel, border: `2px solid ${cfg.borderColor}`, boxShadow: `0 0 24px ${cfg.glowColor}`, overflow: "hidden" }}
      >
        {position === 1 && (
          <LaurelWreath color={cfg.medalColor} className="absolute -inset-3 opacity-70 pointer-events-none" />
        )}
        <Avatar url={entry.avatarUrl} username={entry.username} size={80} />
      </div>

      <div
        className={`flex flex-col items-center justify-center text-center rounded-2xl ${cfg.height} pb-6 px-5 relative overflow-hidden min-h-[200px]`}
        style={{
          background: `linear-gradient(180deg, ${cfg.glowColor} 0%, ${G.panel} 100%)`,
          border: `1px solid ${cfg.borderColor}`,
          boxShadow: `0 0 30px ${cfg.glowColor}`,
        }}
      >
        {/* Top accent bar */}
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: cfg.topBar }} />

        {/* Place badge */}
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4"
          style={{ background: `${cfg.glowColor}`, border: `1px solid ${cfg.borderColor}`, color: cfg.medalColor }}
        >
          {position === 1 && <Crown className="w-3 h-3" />}
          {cfg.label}
        </div>

        <div className="text-xl font-black mb-1" style={{ color: G.text }} data-testid={`text-podium-username-${position}`}>
          {entry.username}
        </div>

        <div className="text-xs mb-3" style={{ color: G.muted }}>
          {fmt(entry.wagered)} wagered
        </div>

        <div className="text-3xl font-black" style={{ color: cfg.medalColor }} data-testid={`text-podium-prize-${position}`}>
          {fmt(entry.prize)}
        </div>
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const { data: entries, isLoading: loadingEntries, dataUpdatedAt } = useListLeaderboard();
  const { data: stats, isLoading: loadingStats } = useGetLeaderboardStats();
  const countdown = useCountdown(stats?.endDate);

  const sorted = entries ? [...entries].sort((a, b) => a.rank - b.rank) : [];
  const top3 = sorted.filter((e) => e.rank <= 3);
  const rest = sorted.filter((e) => e.rank > 3);
  const first = top3.find((e) => e.rank === 1);
  const second = top3.find((e) => e.rank === 2);
  const third = top3.find((e) => e.rank === 3);

  if (!loadingStats && stats && !stats.active) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
          style={{ background: G.panel, border: `1px solid ${G.border}` }}
        >
          <Trophy className="w-9 h-9" style={{ color: G.muted }} />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-tight mb-3" style={{ color: G.text }}>
          No Leaderboard <span className="font-cinzel italic" style={{ color: G.mint }}>Active</span>
        </h1>
        <p className="text-sm leading-relaxed max-w-sm" style={{ color: G.muted }}>
          The monthly wager competition hasn't started yet. Check back soon.
        </p>
        <a
          href="https://stake.com"
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all"
          style={{ background: G.mintFaint, border: `1px solid ${G.borderHi}`, color: G.mint }}
        >
          Sign up on Stake with code <strong>INVICTUS</strong>
        </a>
        <Link href="/previous-results">
          <button
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
            style={{ background: G.panel, border: `1px solid ${G.border}`, color: G.muted }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = G.borderHi; (e.currentTarget as HTMLButtonElement).style.color = G.text; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = G.border; (e.currentTarget as HTMLButtonElement).style.color = G.muted; }}
          >
            <History className="w-4 h-4" />
            View Previous Results
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full pb-24">

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <div
        className="pt-14 pb-10 text-center"
        style={{ background: `linear-gradient(180deg, ${G.panel}cc 0%, transparent 100%)` }}
      >
        <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-5">

          {/* Stake wordmark */}
          <div
            className="font-black uppercase tracking-tight"
            style={{ fontSize: "32px", color: G.text, letterSpacing: "-0.02em" }}
            data-testid="link-stake-logo"
          >
            STAKE<span style={{ color: G.mint }}>.COM</span>
          </div>

          <div>
            <h1
              className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none mb-2"
              style={{ color: G.text }}
            >
              Monthly{" "}
              <span
                className="font-cinzel italic"
                style={{ color: G.mint, textShadow: `0 0 40px ${G.mint}80` }}
              >
                Leaderboard
              </span>
            </h1>
            <div style={{ color: G.muted }}>
              {loadingStats
                ? <Skeleton className="h-5 w-40 mx-auto" />
                : `${stats?.month || "Current Month"} Wager Competition`}
            </div>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap justify-center gap-3">
            <div
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
              style={{ background: G.mintFaint, border: `1px solid ${G.border}` }}
            >
              <Trophy className="w-4 h-4" style={{ color: G.mint }} />
              <span style={{ color: G.muted }}>Prize Pool</span>
              <span className="font-bold" style={{ color: G.mint }}>
                {loadingStats ? "—" : fmt(stats?.totalPrizePool ?? 0)}
              </span>
            </div>
            <div
              className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
              style={{ background: G.panel, border: `1px solid ${G.border}` }}
            >
              <Users className="w-4 h-4" style={{ color: G.mint }} />
              <span style={{ color: G.muted }}>Players</span>
              <span className="font-bold" style={{ color: G.text }}>
                {loadingStats ? "—" : stats?.totalEntries ?? 0}
              </span>
            </div>
          </div>

          {!loadingEntries && dataUpdatedAt > 0 && (
            <p className="text-xs" style={{ color: G.muted + "99" }}>
              Last updated:{" "}
              {new Date(dataUpdatedAt).toLocaleTimeString([], {
                hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short",
              })}
            </p>
          )}

          {/* Countdown */}
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
            style={{ background: G.panel, border: `1px solid ${G.border}` }}
          >
            <Clock className="w-4 h-4" style={{ color: G.mint }} />
            <span style={{ color: G.muted }}>Resets in</span>
            <span className="font-bold tabular-nums" style={{ color: G.text }}>
              {String(countdown.days).padStart(2, "0")}d{" "}
              {String(countdown.hours).padStart(2, "0")}h{" "}
              {String(countdown.minutes).padStart(2, "0")}m{" "}
              <span style={{ color: G.mint }}>{String(countdown.seconds).padStart(2, "0")}s</span>
            </span>
          </div>

        </div>
      </div>

      {/* ── PODIUM ──────────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 md:px-6 mt-10">
        {loadingEntries ? (
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto mb-12">
            {[0, 1, 2].map((i) => <Skeleton key={i} className={`rounded-2xl ${i === 1 ? "h-56" : "h-44"}`} />)}
          </div>
        ) : first && second && third ? (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mb-12 md:items-end"
            data-testid="section-podium"
          >
            <PodiumCard entry={second} position={2} />
            <PodiumCard entry={first} position={1} />
            <PodiumCard entry={third} position={3} />
          </div>
        ) : null}

        {/* ── RANKINGS TABLE ──────────────────────────────────────────────── */}
        {(rest.length > 0 || sorted.length > 0) && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: G.panel, border: `1px solid ${G.border}` }}
          >
            <div
              className="px-6 py-4 flex items-center gap-2"
              style={{ borderBottom: `1px solid ${G.border}` }}
            >
              <Zap className="w-4 h-4" style={{ color: G.mint }} />
              <span className="font-cinzel text-sm font-bold uppercase tracking-widest" style={{ color: G.muted }}>Rankings</span>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[420px]">
              <thead>
                <tr style={{ borderBottom: `1px solid ${G.border}` }}>
                  {["Rank", "Player", "Wagered", "Prize"].map((h, i) => (
                    <th
                      key={h}
                      className="py-3 px-6 text-xs font-semibold uppercase tracking-widest"
                      style={{ color: i === 3 ? G.mint : G.muted, textAlign: i === 0 ? "center" : i >= 2 ? "right" : "left", width: i === 0 ? "80px" : undefined }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 7 }, (_, i) => i + 4).map((rank) => {
                  const entry = rest.find((e) => e.rank === rank);
                  return entry ? (
                  <tr
                    key={entry.id}
                    className="transition-colors"
                    style={{ borderBottom: `1px solid rgba(255,255,255,0.03)` }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = G.mintFaint)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    data-testid={`row-leaderboard-${entry.id}`}
                  >
                    <td className="py-4 px-6 text-center">
                      <span className="text-base font-black tabular-nums" style={{ color: G.muted }}>
                        {String(entry.rank).padStart(2, "0")}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <Avatar url={entry.avatarUrl} username={entry.username} size={32} />
                        <span className="font-bold" style={{ color: G.text }}>{entry.username}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right tabular-nums">
                      <span className="text-sm" style={{ color: G.muted }}>{fmt(entry.wagered)}</span>
                    </td>
                    <td className="py-4 px-6 text-right tabular-nums">
                      <span
                        className="text-sm font-bold"
                        style={{ color: entry.prize > 0 ? G.mint : G.muted + "66" }}
                      >
                        {entry.prize > 0 ? fmt(entry.prize) : "—"}
                      </span>
                    </td>
                  </tr>
                  ) : (
                  <tr key={`empty-${rank}`} style={{ borderBottom: `1px solid rgba(255,255,255,0.03)` }}>
                    <td className="py-4 px-6 text-center">
                      <span className="text-base font-black tabular-nums" style={{ color: G.muted + "40" }}>
                        {String(rank).padStart(2, "0")}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-sm italic" style={{ color: G.muted + "50" }}>No entry</span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span style={{ color: G.muted + "30" }}>—</span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <span style={{ color: G.muted + "30" }}>—</span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!loadingEntries && sorted.length === 0 && (
          <div className="py-20 text-center">
            <Trophy className="w-14 h-14 mx-auto mb-5" style={{ color: G.muted, opacity: 0.2 }} />
            <p className="text-lg font-semibold" style={{ color: G.text }}>No entries yet</p>
            <p className="text-sm mt-1" style={{ color: G.muted }}>Start wagering on Stake to claim the top spot!</p>
          </div>
        )}

        {/* Previous results */}
        <div className="mt-10 text-center">
          <Link href="/previous-results">
            <button
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
              style={{ background: G.panel, border: `1px solid ${G.border}`, color: G.muted }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = G.borderHi; (e.currentTarget as HTMLButtonElement).style.color = G.text; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = G.border; (e.currentTarget as HTMLButtonElement).style.color = G.muted; }}
            >
              <History className="w-4 h-4" />
              Previous Month's Results
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
