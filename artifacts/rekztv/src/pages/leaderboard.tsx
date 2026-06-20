import { useState, useEffect } from "react";
import { useListLeaderboard, useGetLeaderboardStats } from "@workspace/api-client-react";
import { Trophy, Users, Clock, Crown, Medal, History, Zap } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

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

const PODIUM = {
  1: {
    order: "md:order-2",
    scale: "md:scale-105",
    badge: "bg-amber-500/20 border-amber-500/40 text-amber-300",
    border: "border-amber-500/40",
    glow: "shadow-[0_0_40px_rgba(245,158,11,0.18)]",
    bg: "from-amber-500/15 to-transparent",
    bar: "bg-amber-400/70",
    prize: "text-amber-400",
    name: "text-amber-100",
    icon: <Trophy className="w-8 h-8 text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]" />,
    label: "1st",
    extra: "pb-8 pt-12",
  },
  2: {
    order: "md:order-1",
    scale: "",
    badge: "bg-slate-400/15 border-slate-400/30 text-slate-300",
    border: "border-slate-400/30",
    glow: "shadow-[0_0_24px_rgba(148,163,184,0.10)]",
    bg: "from-slate-400/10 to-transparent",
    bar: "bg-slate-400/50",
    prize: "text-slate-300",
    name: "text-slate-100",
    icon: <Medal className="w-7 h-7 text-slate-300 drop-shadow-[0_0_10px_rgba(203,213,225,0.8)]" />,
    label: "2nd",
    extra: "pb-6 pt-10",
  },
  3: {
    order: "md:order-3",
    scale: "",
    badge: "bg-orange-600/15 border-orange-600/30 text-orange-300",
    border: "border-orange-600/30",
    glow: "shadow-[0_0_24px_rgba(234,88,12,0.10)]",
    bg: "from-orange-600/10 to-transparent",
    bar: "bg-orange-500/50",
    prize: "text-orange-400",
    name: "text-orange-100",
    icon: <Medal className="w-7 h-7 text-orange-400 drop-shadow-[0_0_10px_rgba(251,146,60,0.8)]" />,
    label: "3rd",
    extra: "pb-6 pt-10",
  },
} as const;

function PodiumCard({
  entry,
  position,
}: {
  entry: { username: string; wagered: number; prize: number };
  position: 1 | 2 | 3;
}) {
  const c = PODIUM[position];
  return (
    <div className={`relative ${c.order} ${c.scale} transition-transform`} data-testid={`card-podium-${position}`}>
      <div
        className={`relative rounded-2xl border ${c.border} ${c.glow} bg-gradient-to-b ${c.bg} bg-card overflow-hidden flex flex-col items-center text-center ${c.extra} px-6`}
        style={{ background: `linear-gradient(to bottom, var(--card) 0%, transparent 100%), hsl(var(--card))` }}
      >
        <div className={`absolute top-0 inset-x-0 h-0.5 ${c.bar}`} />

        {/* Rank badge */}
        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black uppercase tracking-widest mb-4 ${c.badge}`}>
          {position === 1 && <Crown className="w-3 h-3" />}
          {c.label} Place
        </div>

        {/* Icon */}
        <div className="mb-3">{c.icon}</div>

        {/* Username */}
        <div className={`text-xl font-black mb-1 ${c.name}`} data-testid={`text-podium-username-${position}`}>
          {entry.username}
        </div>

        {/* Wagered */}
        <div className="text-xs text-muted-foreground mb-4">
          {fmt(entry.wagered)} wagered
        </div>

        {/* Prize */}
        <div className={`text-3xl font-black ${c.prize}`} data-testid={`text-podium-prize-${position}`}>
          {fmt(entry.prize)}
        </div>
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const { data: entries, isLoading: loadingEntries } = useListLeaderboard();
  const { data: stats, isLoading: loadingStats } = useGetLeaderboardStats();
  const countdown = useCountdown(stats?.endDate);

  const sorted = entries ? [...entries].sort((a, b) => a.rank - b.rank) : [];
  const top3 = sorted.filter((e) => e.rank <= 3);
  const rest = sorted.filter((e) => e.rank > 3);
  const first = top3.find((e) => e.rank === 1);
  const second = top3.find((e) => e.rank === 2);
  const third = top3.find((e) => e.rank === 3);

  return (
    <div className="w-full pb-24">

      {/* ── HEADER ─────────────────────────────── */}
      <div
        className="pt-14 pb-10 text-center"
        style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.7) 0%, transparent 100%)", backdropFilter: "blur(2px)" }}
      >
        <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-5">

          <a
            href="https://stake.com/?c=rekztv"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all group"
            data-testid="link-stake-logo"
          >
            <img src={stakeLogo} alt="Stake.com" className="h-4 opacity-80 group-hover:opacity-100 transition-opacity" />
            <span className="text-xs text-muted-foreground group-hover:text-primary transition-colors font-medium">
              Use code <strong className="text-foreground">rekztv</strong>
            </span>
          </a>

          <div>
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none mb-2">
              Monthly <span className="text-primary">Leaderboard</span>
            </h1>
            <div className="text-muted-foreground">
              {loadingStats ? <Skeleton className="h-5 w-40 mx-auto" /> : `${stats?.month || "Current Month"} Wager Competition`}
            </div>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap justify-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-medium">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span className="text-muted-foreground">Prize Pool</span>
              <span className="font-bold text-amber-400">
                {loadingStats ? "—" : fmt(stats?.totalPrizePool || 0)}
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-medium">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-muted-foreground">Players</span>
              <span className="font-bold">{loadingStats ? "—" : stats?.totalEntries ?? 0}</span>
            </div>
          </div>

          {/* Countdown */}
          <div
            className="flex items-center gap-4 px-6 py-3 rounded-xl border border-primary/20 bg-primary/5"
            style={{ backdropFilter: "blur(8px)" }}
          >
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-widest">
              <Clock className="w-3.5 h-3.5" /> Resets in
            </div>
            <div className="flex items-center gap-1 tabular-nums font-black text-lg">
              <span className="text-foreground">{String(countdown.days).padStart(2, "0")}</span>
              <span className="text-primary/50">d</span>
              <span className="text-muted-foreground mx-1">:</span>
              <span className="text-foreground">{String(countdown.hours).padStart(2, "0")}</span>
              <span className="text-primary/50">h</span>
              <span className="text-muted-foreground mx-1">:</span>
              <span className="text-foreground">{String(countdown.minutes).padStart(2, "0")}</span>
              <span className="text-primary/50">m</span>
              <span className="text-muted-foreground mx-1">:</span>
              <span className="text-primary">{String(countdown.seconds).padStart(2, "0")}</span>
              <span className="text-primary/70">s</span>
            </div>
          </div>

        </div>
      </div>

      {/* ── PODIUM ─────────────────────────────── */}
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

        {/* ── REST OF TABLE ───────────────────── */}
        {rest.length > 0 && (
          <div
            className="rounded-2xl overflow-hidden border border-white/8"
            style={{ background: "rgba(8,12,24,0.6)", backdropFilter: "blur(12px)" }}
          >
            <div className="px-6 py-4 border-b border-white/5 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Rankings</span>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="py-3 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-widest w-20 text-center">Rank</th>
                  <th className="py-3 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-widest">Player</th>
                  <th className="py-3 px-6 text-xs font-semibold text-muted-foreground uppercase tracking-widest text-right">Wagered</th>
                  <th className="py-3 px-6 text-xs font-semibold text-primary/70 uppercase tracking-widest text-right">Prize</th>
                </tr>
              </thead>
              <tbody>
                {rest.map((entry, i) => (
                  <tr
                    key={entry.id}
                    className="border-b border-white/[0.04] hover:bg-white/[0.025] transition-colors"
                    data-testid={`row-leaderboard-${entry.id}`}
                  >
                    <td className="py-4 px-6 text-center">
                      <span className="text-base font-black text-muted-foreground/60 tabular-nums">
                        {String(entry.rank).padStart(2, "0")}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-bold text-foreground">{entry.username}</span>
                    </td>
                    <td className="py-4 px-6 text-right tabular-nums">
                      <span className="text-sm text-muted-foreground">{fmt(entry.wagered)}</span>
                    </td>
                    <td className="py-4 px-6 text-right tabular-nums">
                      <span className={`text-sm font-bold ${entry.prize > 0 ? "text-primary" : "text-muted-foreground/40"}`}>
                        {entry.prize > 0 ? fmt(entry.prize) : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty state */}
        {!loadingEntries && sorted.length === 0 && (
          <div className="py-20 text-center text-muted-foreground">
            <Trophy className="w-14 h-14 mx-auto mb-5 opacity-15" />
            <p className="text-lg font-semibold">No entries yet</p>
            <p className="text-sm mt-1 opacity-60">Start wagering to claim the top spot!</p>
          </div>
        )}

        {/* Previous results */}
        <div className="mt-10 text-center">
          <Link href="/previous-results">
            <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all text-sm font-medium text-muted-foreground hover:text-foreground">
              <History className="w-4 h-4" />
              Previous Month's Results
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
