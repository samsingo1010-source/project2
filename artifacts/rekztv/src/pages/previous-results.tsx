import { useListPreviousLeaderboard } from "@workspace/api-client-react";
import { Trophy, Crown, Medal, History, ArrowLeft, Users, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

const MEDAL_COLORS: Record<number, string> = { 1: "#F59E0B", 2: "#94A3B8", 3: "#CD7C2F" };
const PODIUM_GLOW: Record<number, string> = {
  1: "rgba(245,158,11,0.18)",
  2: "rgba(148,163,184,0.12)",
  3: "rgba(205,124,47,0.12)",
};
const PODIUM_BORDER: Record<number, string> = {
  1: "rgba(245,158,11,0.45)",
  2: "rgba(148,163,184,0.30)",
  3: "rgba(205,124,47,0.30)",
};
const RANK_ICONS: Record<number, JSX.Element> = {
  1: <Trophy className="w-10 h-10 drop-shadow-[0_0_14px_rgba(251,191,36,0.9)]" style={{ color: "#F59E0B" }} />,
  2: <Medal className="w-9 h-9 drop-shadow-[0_0_10px_rgba(203,213,225,0.8)]" style={{ color: "#94A3B8" }} />,
  3: <Medal className="w-9 h-9 drop-shadow-[0_0_10px_rgba(205,124,47,0.8)]" style={{ color: "#CD7C2F" }} />,
};
const RANK_LABELS: Record<number, string> = { 1: "1st Place", 2: "2nd Place", 3: "3rd Place" };

export default function PreviousResults() {
  const { data, isLoading, isError } = useListPreviousLeaderboard();

  const top3 = (data?.entries ?? []).filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);
  const rest = (data?.entries ?? []).filter((e) => e.rank > 3);
  const totalPrize = (data?.entries ?? []).reduce((s, e) => s + e.prize, 0);

  return (
    <div className="w-full pb-24">

      {/* ── HEADER ─────────────────────────────── */}
      <div
        className="pt-14 pb-10 text-center"
        style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.7) 0%, transparent 100%)", backdropFilter: "blur(2px)" }}
      >
        <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-5">

          <Link href="/leaderboard">
            <button className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors font-medium">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Leaderboard
            </button>
          </Link>

          <div>
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none mb-2">
              Previous <span className="text-primary">Results</span>
            </h1>
            <div className="text-muted-foreground">
              {isLoading ? (
                <Skeleton className="h-5 w-64 mx-auto" />
              ) : data ? (
                `${data.month} · ${fmtDate(data.dateStart)} – ${fmtDate(data.dateEnd)}`
              ) : null}
            </div>
          </div>

          {/* Stats row */}
          {!isLoading && data && (
            <div className="flex flex-wrap justify-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-medium">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span className="text-muted-foreground">Total Prizes</span>
                <span className="font-bold text-amber-400">{fmt(totalPrize)}</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm font-medium">
                <Users className="w-4 h-4 text-primary" />
                <span className="text-muted-foreground">Winners</span>
                <span className="font-bold">{data.entries.length}</span>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── CONTENT ─────────────────────────────── */}
      <div className="container mx-auto px-4 md:px-6 mt-10">

        {/* Empty / error */}
        {(isError || (!isLoading && !data)) && (
          <div className="py-24 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-6 bg-primary/5 border border-primary/15">
              <History className="w-9 h-9 text-primary opacity-50" />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tight mb-2">No Previous Results Yet</h2>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto">
              There's no previous competition data yet. Check back after the current month ends.
            </p>
            <Link href="/leaderboard">
              <button className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-sm font-medium text-muted-foreground hover:text-foreground">
                View Current Leaderboard
              </button>
            </Link>
          </div>
        )}

        {/* Podium skeleton */}
        {isLoading && (
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto mb-12">
            {[0, 1, 2].map((i) => <Skeleton key={i} className={`rounded-2xl ${i === 1 ? "h-56" : "h-44"}`} />)}
          </div>
        )}

        {/* Podium */}
        {!isLoading && top3.length === 3 && (
          <div className="flex flex-col md:grid md:grid-cols-3 gap-4 mb-10 md:items-end max-w-4xl mx-auto">
            {[top3[1], top3[0], top3[2]].map((entry) => {
              const pos = entry.rank as 1 | 2 | 3;
              const mobileOrder = pos === 1 ? "order-1" : pos === 2 ? "order-2" : "order-3";
              const desktopOrder = pos === 2 ? "md:order-1" : pos === 1 ? "md:order-2" : "md:order-3";
              return (
                <div key={entry.rank} className={`relative pt-6 ${mobileOrder} ${desktopOrder}`}>
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-16 h-16 rounded-full bg-card border border-white/10 shadow-lg">
                    {RANK_ICONS[pos]}
                  </div>
                  <div
                    className={`flex flex-col items-center justify-center text-center rounded-2xl border ${pos === 1 ? "pt-14" : "pt-10"} pb-6 px-5 relative overflow-hidden min-h-[190px]`}
                    style={{
                      background: `linear-gradient(180deg, ${PODIUM_GLOW[pos]} 0%, rgba(10,15,30,0.3) 100%)`,
                      border: `1px solid ${PODIUM_BORDER[pos]}`,
                      boxShadow: pos === 1 ? `0 0 32px ${PODIUM_GLOW[1]}` : undefined,
                    }}
                  >
                    <div className="h-0.5 w-full absolute top-0 left-0" style={{ background: `linear-gradient(90deg, transparent, ${MEDAL_COLORS[pos]}, transparent)` }} />
                    <img src={stakeLogo} alt="Stake.com" className="h-4 opacity-50 mb-3" />

                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3"
                      style={{ background: `${MEDAL_COLORS[pos]}22`, border: `1px solid ${MEDAL_COLORS[pos]}55`, color: MEDAL_COLORS[pos] }}>
                      {pos === 1 && <Crown className="w-3 h-3" />}
                      {RANK_LABELS[pos]}
                    </div>
                    <div className="text-lg font-black mb-1">{entry.username}</div>
                    <div className="text-xs text-muted-foreground mb-3">{fmt(entry.wagered)} wagered</div>
                    <div className="text-3xl font-black" style={{ color: MEDAL_COLORS[pos] }}>{fmt(entry.prize)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table skeleton */}
        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
          </div>
        )}

        {/* Rest table */}
        {!isLoading && rest.length > 0 && (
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
                {rest.map((entry) => (
                  <tr
                    key={entry.rank}
                    className="border-b border-white/[0.04] hover:bg-white/[0.025] transition-colors"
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

      </div>
    </div>
  );
}
