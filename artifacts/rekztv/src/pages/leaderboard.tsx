import { useState, useEffect } from "react";
import { useListLeaderboard, useGetLeaderboardStats } from "@workspace/api-client-react";
import { Trophy, Users, Clock, Crown, Medal, History } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";

function useCountdown(endDate?: string) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = endDate
        ? new Date(endDate)
        : new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
      const diff = Math.max(0, end.getTime() - now.getTime());
      setTimeLeft({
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

  return timeLeft;
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="text-2xl font-black tabular-nums text-foreground w-12 text-center">
        {String(value).padStart(2, "0")}
      </div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-0.5">{label}</div>
    </div>
  );
}

const PODIUM_CONFIG = {
  1: {
    label: "1st Place",
    bg: "bg-gradient-to-b from-amber-500/20 to-amber-500/5",
    border: "border-amber-500/40",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.15)]",
    iconColor: "text-amber-400",
    prizeColor: "text-amber-400",
    nameColor: "text-amber-100",
    badgeBg: "bg-amber-500/20 border-amber-500/40",
    badgeText: "text-amber-300",
    height: "pt-14",
  },
  2: {
    label: "2nd Place",
    bg: "bg-gradient-to-b from-slate-400/15 to-slate-400/5",
    border: "border-slate-400/35",
    glow: "shadow-[0_0_20px_rgba(148,163,184,0.10)]",
    iconColor: "text-slate-300",
    prizeColor: "text-slate-300",
    nameColor: "text-slate-100",
    badgeBg: "bg-slate-400/15 border-slate-400/30",
    badgeText: "text-slate-300",
    height: "pt-10",
  },
  3: {
    label: "3rd Place",
    bg: "bg-gradient-to-b from-orange-600/15 to-orange-600/5",
    border: "border-orange-600/35",
    glow: "shadow-[0_0_20px_rgba(234,88,12,0.10)]",
    iconColor: "text-orange-400",
    prizeColor: "text-orange-400",
    nameColor: "text-orange-100",
    badgeBg: "bg-orange-600/15 border-orange-600/30",
    badgeText: "text-orange-300",
    height: "pt-10",
  },
} as const;

const TROPHY_ICONS = {
  1: <Trophy className="w-14 h-14 text-amber-400 drop-shadow-[0_0_16px_rgba(251,191,36,0.9)]" />,
  2: <Medal className="w-12 h-12 text-slate-300 drop-shadow-[0_0_14px_rgba(203,213,225,0.8)]" />,
  3: <Medal className="w-12 h-12 text-orange-400 drop-shadow-[0_0_14px_rgba(251,146,60,0.8)]" />,
} as const;

function PodiumCard({ entry, position }: { entry: { username: string; wagered: number; prize: number }; position: 1 | 2 | 3 }) {
  const cfg = PODIUM_CONFIG[position];

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="relative pt-6" data-testid={`card-podium-${position}`}>
      {/* Overlapping trophy icon */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-20 h-20 rounded-full bg-card border border-white/10 shadow-lg">
        {TROPHY_ICONS[position]}
      </div>

      <div className={`flex flex-col items-center justify-center text-center rounded-2xl border ${cfg.bg} ${cfg.border} ${cfg.glow} ${cfg.height} pb-6 px-5 relative overflow-hidden min-h-[200px]`}>
        <div className={`absolute top-0 left-0 right-0 h-0.5 ${position === 1 ? 'bg-amber-400/60' : position === 2 ? 'bg-slate-400/40' : 'bg-orange-500/40'}`} />

        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider mb-4 ${cfg.badgeBg} ${cfg.badgeText}`}>
          {position === 1 ? <Crown className="w-3 h-3" /> : null}
          {cfg.label}
        </div>

        <div className={`text-xl font-black mb-1 ${cfg.nameColor}`} data-testid={`text-podium-username-${position}`}>
          {entry.username}
        </div>

        <div className="text-xs text-muted-foreground mb-3">
          {formatCurrency(entry.wagered)} wagered
        </div>

        <div className={`text-3xl font-black ${cfg.prizeColor}`} data-testid={`text-podium-prize-${position}`}>
          {formatCurrency(entry.prize)}
        </div>
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const { data: entries, isLoading: isLoadingEntries } = useListLeaderboard();
  const { data: stats, isLoading: isLoadingStats } = useGetLeaderboardStats();
  const countdown = useCountdown(stats?.endDate);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

  const sorted = entries ? [...entries].sort((a, b) => a.rank - b.rank) : [];
  const top3 = sorted.filter((e) => e.rank <= 3);
  const rest = sorted.filter((e) => e.rank > 3);

  const first = top3.find((e) => e.rank === 1);
  const second = top3.find((e) => e.rank === 2);
  const third = top3.find((e) => e.rank === 3);

  return (
    <div className="w-full pb-24">
      {/* Header */}
      <div className="pt-12 pb-12" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.6) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-center md:items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <a
                href="https://stake.com/?c=rekztv"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 mb-4 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all group"
                data-testid="link-stake-logo"
              >
                <img src={stakeLogo} alt="Stake.com" className="h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
                <span className="text-xs text-muted-foreground group-hover:text-primary transition-colors font-medium">Use code <strong className="text-foreground">rekztv</strong></span>
              </a>
              <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter mb-2">
                Monthly <span className="text-primary">Leaderboard</span>
              </h1>
              <div className="text-muted-foreground text-lg">
                {isLoadingStats ? <Skeleton className="h-6 w-48" /> : `${stats?.month || "Current Month"} Wager Competition`}
              </div>
            </div>

            {/* Stats + Countdown */}
            <div className="flex flex-col gap-3 items-center md:items-end w-full md:w-auto">
              {/* Prize Pool + Players */}
              <div className="flex gap-2">
                <div className="bg-background/50 border border-white/10 px-3 py-2 rounded-lg backdrop-blur-sm">
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Trophy className="w-3 h-3" /> Prize Pool
                  </div>
                  <div className="text-base font-bold text-primary">
                    {isLoadingStats ? <Skeleton className="h-5 w-20" /> : formatCurrency(stats?.totalPrizePool || 0)}
                  </div>
                </div>
                <div className="bg-background/50 border border-white/10 px-3 py-2 rounded-lg backdrop-blur-sm">
                  <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Users className="w-3 h-3" /> Players
                  </div>
                  <div className="text-base font-bold">
                    {isLoadingStats ? <Skeleton className="h-5 w-8" /> : stats?.totalEntries || 0}
                  </div>
                </div>
              </div>
              {/* Countdown */}
              <div className="bg-background/50 border border-primary/20 px-5 py-3 rounded-lg backdrop-blur-sm w-full">
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Resets In
                </div>
                <div className="flex items-center gap-2">
                  <CountdownUnit value={countdown.days} label="days" />
                  <span className="text-muted-foreground font-bold mb-2">:</span>
                  <CountdownUnit value={countdown.hours} label="hrs" />
                  <span className="text-muted-foreground font-bold mb-2">:</span>
                  <CountdownUnit value={countdown.minutes} label="min" />
                  <span className="text-muted-foreground font-bold mb-2">:</span>
                  <CountdownUnit value={countdown.seconds} label="sec" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 mt-20">

        {/* Podium */}
        {isLoadingEntries ? (
          <div className="grid grid-cols-3 gap-4 mb-10">
            {[2, 1, 3].map((p) => (
              <Skeleton key={p} className={`rounded-2xl ${p === 1 ? "h-52" : "h-44"}`} />
            ))}
          </div>
        ) : first && second && third ? (
          <div className="flex flex-col md:grid md:grid-cols-3 gap-4 mb-10 md:items-end max-w-4xl mx-auto" data-testid="section-podium">
            <div className="order-2 md:order-1"><PodiumCard entry={second} position={2} /></div>
            <div className="order-1 md:order-2"><PodiumCard entry={first} position={1} /></div>
            <div className="order-3 md:order-3"><PodiumCard entry={third} position={3} /></div>
          </div>
        ) : null}

        {/* Rest of leaderboard */}
        {rest.length > 0 && (
          <div className="rounded-xl overflow-hidden shadow-2xl border border-white/10" style={{ background: "rgba(10,15,30,0.5)", backdropFilter: "blur(8px)" }}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-background/50 border-b border-white/5">
                    <th className="py-4 px-6 font-semibold text-muted-foreground text-sm uppercase tracking-widest w-24 text-center">Rank</th>
                    <th className="py-4 px-6 font-semibold text-muted-foreground text-sm uppercase tracking-widest">Username</th>
                    <th className="py-4 px-6 font-semibold text-muted-foreground text-sm uppercase tracking-widest text-right">Wagered</th>
                    <th className="py-4 px-6 font-semibold text-primary/80 text-sm uppercase tracking-widest text-right">Prize</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {rest.map((entry) => (
                    <tr key={entry.id} className="hover:bg-white/[0.02] transition-colors" data-testid={`row-leaderboard-${entry.id}`}>
                      <td className="py-4 px-6 text-center">
                        <span className="text-lg font-bold text-muted-foreground">{entry.rank}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-bold text-base font-sans text-foreground">{entry.username}</span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="text-base font-medium text-foreground">{formatCurrency(entry.wagered)}</span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`text-base font-bold ${entry.prize > 0 ? "text-primary" : "text-muted-foreground"}`}>
                          {entry.prize > 0 ? formatCurrency(entry.prize) : "-"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isLoadingEntries && sorted.length === 0 && (
          <div className="py-16 text-center text-muted-foreground">
            <Trophy className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <div className="text-lg font-medium">No entries yet for this month.</div>
            <div className="text-sm mt-1">Start wagering to secure the first spot!</div>
          </div>
        )}

        {/* Previous Results link */}
        <div className="mt-12 text-center">
          <Link href="/previous-results">
            <button className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20 transition-all text-sm font-medium text-muted-foreground hover:text-foreground">
              <History className="w-4 h-4" />
              View Previous Month's Results
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
