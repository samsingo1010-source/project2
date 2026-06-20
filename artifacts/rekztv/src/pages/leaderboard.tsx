import { useListLeaderboard, useGetLeaderboardStats } from "@workspace/api-client-react";
import { Trophy, Users, Crown, Medal } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";

export default function Leaderboard() {
  const { data: entries, isLoading: isLoadingEntries } = useListLeaderboard();
  const { data: stats, isLoading: isLoadingStats } = useGetLeaderboardStats();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="w-full pb-24">
      {/* Header */}
      <div className="bg-card border-b border-white/5 pt-12 pb-12">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div>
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
                {isLoadingStats ? (
                  <Skeleton className="h-6 w-48" />
                ) : (
                  `${stats?.month || 'Current Month'} Wager Competition`
                )}
              </div>
            </div>

            {/* Stats row */}
            <div className="flex gap-4">
              <div className="bg-background/50 border border-white/10 px-5 py-3 rounded-lg backdrop-blur-sm">
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Trophy className="w-3 h-3" /> Prize Pool
                </div>
                <div className="text-xl font-bold text-primary">
                  {isLoadingStats ? <Skeleton className="h-7 w-24" /> : formatCurrency(stats?.totalPrizePool || 0)}
                </div>
              </div>
              <div className="bg-background/50 border border-white/10 px-5 py-3 rounded-lg backdrop-blur-sm hidden sm:block">
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Users className="w-3 h-3" /> Players
                </div>
                <div className="text-xl font-bold">
                  {isLoadingStats ? <Skeleton className="h-7 w-12" /> : stats?.totalEntries || 0}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 mt-12">
        {/* The Table */}
        <div className="bg-card border border-white/10 rounded-xl overflow-hidden shadow-2xl relative">
          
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
                {isLoadingEntries ? (
                  Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-4 px-6 text-center"><Skeleton className="h-6 w-8 mx-auto" /></td>
                      <td className="py-4 px-6"><Skeleton className="h-6 w-32" /></td>
                      <td className="py-4 px-6"><Skeleton className="h-6 w-24 ml-auto" /></td>
                      <td className="py-4 px-6"><Skeleton className="h-6 w-20 ml-auto" /></td>
                    </tr>
                  ))
                ) : entries && entries.length > 0 ? (
                  entries.sort((a, b) => a.rank - b.rank).map((entry) => {
                    const isTop3 = entry.rank <= 3;
                    const isFirst = entry.rank === 1;
                    const isSecond = entry.rank === 2;
                    const isThird = entry.rank === 3;

                    return (
                      <tr 
                        key={entry.id} 
                        className={`transition-colors relative group ${
                          isTop3 ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        {/* Rank */}
                        <td className="py-5 px-6 text-center">
                          <div className="flex justify-center">
                            {isFirst ? (
                              <Crown className="w-7 h-7 text-primary drop-shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                            ) : isSecond ? (
                              <Medal className="w-7 h-7 text-slate-300 drop-shadow-[0_0_8px_rgba(203,213,225,0.5)]" />
                            ) : isThird ? (
                              <Medal className="w-7 h-7 text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.5)]" />
                            ) : (
                              <span className="text-xl font-bold text-muted-foreground w-7 h-7 flex items-center justify-center">
                                {entry.rank}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Username */}
                        <td className="py-5 px-6">
                          <div className={`font-bold text-lg font-sans ${isFirst ? 'text-primary' : 'text-foreground'}`}>
                            {entry.username}
                          </div>
                        </td>

                        {/* Wagered */}
                        <td className="py-5 px-6 text-right">
                          <div className="text-lg font-medium text-foreground tracking-tight">
                            {formatCurrency(entry.wagered)}
                          </div>
                        </td>

                        {/* Prize */}
                        <td className="py-5 px-6 text-right">
                          <div className={`text-lg font-bold tracking-tight ${entry.prize > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                            {entry.prize > 0 ? formatCurrency(entry.prize) : '-'}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="py-16 text-center text-muted-foreground">
                      <Trophy className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      <div className="text-lg font-medium">No entries yet for this month.</div>
                      <div className="text-sm mt-1">Start wagering to secure the first spot!</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
