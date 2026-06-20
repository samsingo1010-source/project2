import { useListPreviousLeaderboard } from "@workspace/api-client-react";
import { Trophy, Crown, Medal, History, ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";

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

  const fmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

  const top3 = (data?.entries ?? []).filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);
  const rest = (data?.entries ?? []).filter((e) => e.rank > 3);
  const totalPrize = (data?.entries ?? []).reduce((s, e) => s + e.prize, 0);

  return (
    <div className="w-full pb-24">
      {/* Header */}
      <div className="pt-12 pb-12" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.6) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <Link href="/leaderboard">
                <button className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors mb-4 font-medium">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Leaderboard
                </button>
              </Link>
              <div className="flex items-center gap-3 mb-2">
                <History className="w-6 h-6 text-primary" />
                <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">
                  Previous <span className="text-primary">Results</span>
                </h1>
              </div>
              {isLoading ? (
                <Skeleton className="h-6 w-56" />
              ) : data ? (
                <div className="text-muted-foreground text-lg">
                  {data.month} · {fmtDate(data.dateStart)} – {fmtDate(data.dateEnd)}
                </div>
              ) : null}
            </div>

            {/* Stats */}
            <div className="flex gap-2">
              <div className="bg-background/50 border border-white/10 px-4 py-3 rounded-lg backdrop-blur-sm">
                <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Trophy className="w-3 h-3" /> Total Prizes
                </div>
                <div className="text-base font-bold text-primary">
                  {isLoading ? <Skeleton className="h-5 w-20" /> : fmt(totalPrize)}
                </div>
              </div>
              <div className="bg-background/50 border border-white/10 px-4 py-3 rounded-lg backdrop-blur-sm">
                <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1">
                  Winners
                </div>
                <div className="text-base font-bold">
                  {isLoading ? <Skeleton className="h-5 w-8" /> : data?.entries.length ?? 0}
                </div>
              </div>
              <a
                href="https://stake.com/?c=rekztv"
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all group self-stretch"
              >
                <img src={stakeLogo} alt="Stake.com" className="h-3 opacity-70 group-hover:opacity-100 transition-opacity" />
                <span className="text-[11px] text-muted-foreground group-hover:text-primary transition-colors font-medium">Use code <strong className="text-foreground">rekztv</strong></span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 mt-20">
        {/* No data / error state */}
        {(isError || (!isLoading && !data)) && (
          <div className="py-24 text-center">
            <div
              className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-6"
              style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.15)" }}
            >
              <History className="w-9 h-9 text-primary opacity-60" />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tight mb-2">No Previous Results Yet</h2>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto">
              There's no previous competition data available. Check back after the current month ends.
            </p>
            <Link href="/leaderboard">
              <button className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-sm font-medium text-muted-foreground hover:text-foreground">
                View Current Leaderboard
              </button>
            </Link>
          </div>
        )}

        {/* Podium */}
        {isLoading ? (
          <div className="grid grid-cols-3 gap-4 mb-10 max-w-4xl mx-auto">
            {[2, 1, 3].map((p) => (
              <Skeleton key={p} className={`rounded-2xl ${p === 1 ? "h-52" : "h-44"}`} />
            ))}
          </div>
        ) : top3.length === 3 ? (
          <div className="grid grid-cols-3 gap-4 mb-10 items-end max-w-4xl mx-auto">
            {[top3[1], top3[0], top3[2]].map((entry) => {
              const pos = entry.rank as 1 | 2 | 3;
              return (
                <div key={entry.rank} className="relative pt-6">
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
        ) : null}

        {/* Full table */}
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 7 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
          </div>
        ) : rest.length > 0 ? (
          <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl" style={{ background: "rgba(10,15,30,0.5)", backdropFilter: "blur(8px)" }}>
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
                    <tr key={entry.rank} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-6 text-center">
                        <span className="text-lg font-bold text-muted-foreground">{entry.rank}</span>
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-bold text-base font-sans text-foreground">{entry.username}</span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="text-base font-medium text-foreground">{fmt(entry.wagered)}</span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className={`text-base font-bold ${entry.prize > 0 ? "text-primary" : "text-muted-foreground"}`}>
                          {entry.prize > 0 ? fmt(entry.prize) : "–"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
