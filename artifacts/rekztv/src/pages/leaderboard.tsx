import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useListLeaderboard, useGetLeaderboardStats } from "@workspace/api-client-react";
import { Trophy, Users, Clock, Crown, Medal, History, Zap } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";
import { LEADERBOARD_ACTIVE } from "@/lib/leaderboard-config";
import { FadeUp, FadeIn, Stagger, StaggerItem } from "@/components/motion";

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
    order: "order-1 md:order-2",
    hoverGlow: "rgba(245,158,11,0.2)",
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
    order: "order-2 md:order-1",
    hoverGlow: "rgba(148,163,184,0.15)",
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
    order: "order-3 md:order-3",
    hoverGlow: "rgba(234,88,12,0.15)",
  },
} as const;

const TROPHY_ICONS = {
  1: <Trophy className="w-14 h-14 text-amber-400 drop-shadow-[0_0_16px_rgba(251,191,36,0.9)]" />,
  2: <Medal className="w-12 h-12 text-slate-300 drop-shadow-[0_0_14px_rgba(203,213,225,0.8)]" />,
  3: <Medal className="w-12 h-12 text-orange-400 drop-shadow-[0_0_14px_rgba(251,146,60,0.8)]" />,
} as const;

function PodiumCard({
  entry,
  position,
}: {
  entry: { username: string; wagered: number; prize: number };
  position: 1 | 2 | 3;
}) {
  const cfg = PODIUM_CONFIG[position];
  return (
    <motion.div
      className={`relative pt-6 ${cfg.order}`}
      data-testid={`card-podium-${position}`}
      whileHover={{ y: -6, boxShadow: `0 16px 48px ${cfg.hoverGlow}` }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      {/* Overlapping trophy icon */}
      <motion.div
        className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-20 h-20 rounded-full bg-card border border-white/10 shadow-lg"
        whileHover={{ rotate: position === 1 ? [0, -8, 8, 0] : undefined }}
        transition={{ duration: 0.4 }}
      >
        {TROPHY_ICONS[position]}
      </motion.div>

      <div className={`flex flex-col items-center justify-center text-center rounded-2xl border ${cfg.bg} ${cfg.border} ${cfg.glow} ${cfg.height} pb-6 px-5 relative overflow-hidden min-h-[200px]`}>
        <div className={`absolute top-0 left-0 right-0 h-0.5 ${position === 1 ? "bg-amber-400/60" : position === 2 ? "bg-slate-400/40" : "bg-orange-500/40"}`} />

        <img src={stakeLogo} alt="Stake.com" className="h-4 opacity-50 mb-3" />

        <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider mb-4 ${cfg.badgeBg} ${cfg.badgeText}`}>
          {position === 1 ? <Crown className="w-3 h-3" /> : null}
          {cfg.label}
        </div>

        <div className={`text-xl font-black mb-1 ${cfg.nameColor}`} data-testid={`text-podium-username-${position}`}>
          {entry.username}
        </div>

        <div className="text-xs text-muted-foreground mb-3">
          {fmt(entry.wagered)} wagered
        </div>

        <div className={`text-3xl font-black ${cfg.prizeColor}`} data-testid={`text-podium-prize-${position}`}>
          {fmt(entry.prize)}
        </div>
      </div>
    </motion.div>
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

  if (!LEADERBOARD_ACTIVE) {
    return (
      <FadeUp className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
        <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6">
          <Trophy className="w-9 h-9 text-muted-foreground/40" />
        </div>
        <h1 className="text-3xl font-black uppercase tracking-tight mb-3">
          No Leaderboard <span className="text-primary">Active</span>
        </h1>
        <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
          The monthly wager competition hasn't started yet. Check back soon — prizes and rankings will appear here once it kicks off.
        </p>
        <a
          href="https://stake.com/?offer=rekz&c=3eo7TyQF"
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/10 border border-primary/30 text-primary font-semibold hover:bg-primary/20 transition-all text-sm"
        >
          Sign up on Stake with code <strong>rekz</strong>
        </a>
      </FadeUp>
    );
  }

  return (
    <div className="w-full pb-24">

      {/* ── HEADER ─────────────────────────────── */}
      <FadeUp
        className="pt-14 pb-10 text-center"
        style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.7) 0%, transparent 100%)", backdropFilter: "blur(2px)" }}
      >
        <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-5">

          <motion.a
            href="https://stake.com/?offer=rekz&c=3eo7TyQF"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-colors group"
            data-testid="link-stake-logo"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
          >
            <img src={stakeLogo} alt="Stake.com" className="h-4 opacity-80 group-hover:opacity-100 transition-opacity" />
            <span className="text-xs text-muted-foreground group-hover:text-primary transition-colors font-medium">
              Use code <strong className="text-foreground">rekz</strong>
            </span>
          </motion.a>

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

          {/* Last updated */}
          {!loadingEntries && dataUpdatedAt > 0 && (
            <p className="text-xs text-muted-foreground/60">
              Last updated:{" "}
              {new Date(dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short" })}
            </p>
          )}

          {/* Countdown */}
          <motion.div
            className="flex flex-col items-center gap-1.5 px-6 py-3 rounded-xl border border-primary/20 bg-primary/5 w-full max-w-xs sm:max-w-none sm:w-auto sm:flex-row sm:gap-4"
            style={{ backdropFilter: "blur(8px)" }}
            whileHover={{ borderColor: "rgba(59,130,246,0.4)" }}
            transition={{ duration: 0.2 }}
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
          </motion.div>

        </div>
      </FadeUp>

      {/* ── PODIUM ─────────────────────────────── */}
      <div className="container mx-auto px-4 md:px-6 mt-10">
        {loadingEntries ? (
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto mb-12">
            {[0, 1, 2].map((i) => <Skeleton key={i} className={`rounded-2xl ${i === 1 ? "h-56" : "h-44"}`} />)}
          </div>
        ) : first && second && third ? (
          <Stagger
            className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mb-12 md:items-end"
            staggerChildren={0.12}
            delayChildren={0.05}
          >
            <StaggerItem><PodiumCard entry={second} position={2} /></StaggerItem>
            <StaggerItem><PodiumCard entry={first}  position={1} /></StaggerItem>
            <StaggerItem><PodiumCard entry={third}  position={3} /></StaggerItem>
          </Stagger>
        ) : null}

        {/* ── REST OF TABLE ───────────────────── */}
        {rest.length > 0 && (
          <FadeUp>
            <div
              className="rounded-2xl overflow-hidden border border-white/8"
              style={{ background: "rgba(8,12,24,0.6)", backdropFilter: "blur(12px)" }}
              data-testid="section-podium"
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
                    <motion.tr
                      key={entry.id}
                      className="border-b border-white/[0.04] transition-colors"
                      data-testid={`row-leaderboard-${entry.id}`}
                      initial={{ opacity: 0, x: -12 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.35, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                      whileHover={{ backgroundColor: "rgba(255,255,255,0.025)" }}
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
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FadeUp>
        )}

        {/* Empty state */}
        {!loadingEntries && sorted.length === 0 && (
          <FadeIn className="py-20 text-center text-muted-foreground">
            <Trophy className="w-14 h-14 mx-auto mb-5 opacity-15" />
            <p className="text-lg font-semibold">No entries yet</p>
            <p className="text-sm mt-1 opacity-60">Start wagering to claim the top spot!</p>
          </FadeIn>
        )}

        {/* Previous results */}
        <FadeIn className="mt-10 text-center" delay={0.1}>
          <Link href="/previous-results">
            <motion.button
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/10 bg-white/5 font-medium text-sm text-muted-foreground hover:text-foreground transition-colors"
              whileHover={{ scale: 1.04, borderColor: "rgba(255,255,255,0.2)", backgroundColor: "rgba(255,255,255,0.08)" }}
              whileTap={{ scale: 0.97 }}
            >
              <History className="w-4 h-4" />
              Previous Month's Results
            </motion.button>
          </Link>
        </FadeIn>
      </div>
    </div>
  );
}
