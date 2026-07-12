import { Link } from "wouter";
import { Copy, ChevronRight, Trophy, Gift, Crown, ArrowRight, TrendingUp, Zap, Swords } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SiDiscord, SiX, SiKick, SiInstagram } from "react-icons/si";
import { useGetLeaderboardStats, useListLeaderboard } from "@workspace/api-client-react";

const MEDAL_COLORS = ["#F5A800", "#E2E8F0", "#CD7F32"]; // Gold, Silver, Bronze
const RANK_LABELS = ["I", "II", "III"]; // Roman numerals

const LaurelWreath = ({ color, className }: { color: string; className?: string }) => (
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

function LeaderboardCard({
  entry,
  rank,
  color,
  height,
  isFirst = false,
  formatCurrency,
}: {
  entry: { id: string | number; username: string; wagered: number; prize: number };
  rank: number;
  color: string;
  height: string;
  isFirst?: boolean;
  formatCurrency: (n: number) => string;
}) {
  return (
    <div
      className={`flex-1 glass-card rounded-2xl overflow-hidden relative flex flex-col items-center p-6 ${height} transition-transform duration-500 hover:-translate-y-2`}
      style={{ borderTop: `2px solid ${color}` }}
    >
      <div className="absolute inset-0 bg-medallion opacity-30 mix-blend-overlay" />
      {isFirst && <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-48 h-48 bg-primary/20 blur-3xl rounded-full" />}

      <div className="relative z-10 flex flex-col items-center w-full h-full justify-between">
        <div className="relative flex items-center justify-center w-20 h-20 mb-2">
          <LaurelWreath color={color} className="absolute inset-0 w-full h-full drop-shadow-md" />
          <span className="font-cinzel text-xl font-black drop-shadow-md" style={{ color }}>
            {RANK_LABELS[rank]}
          </span>
        </div>

        <div className="text-center w-full mt-2">
          <p className="font-outfit font-bold text-xl text-white truncate px-2">{entry.username}</p>
          <div className="w-full h-[1px] bg-white/10 my-3 relative">
            <div
              className="absolute left-1/2 -translate-x-1/2 -top-[3px] w-1.5 h-1.5 rotate-45"
              style={{ background: color }}
            />
          </div>
          <p className="text-white/40 font-outfit text-xs uppercase tracking-[0.15em] mb-1">Total Wagered</p>
          <p className="font-outfit font-medium text-sm text-white/80 mb-4">{formatCurrency(entry.wagered)}</p>
        </div>

        <div className="mt-auto bg-black/60 w-full py-3 rounded-lg border border-white/5 flex flex-col items-center justify-center backdrop-blur-sm">
          <span className="text-[10px] uppercase tracking-widest text-white/50 mb-1 font-cinzel">Prize</span>
          <p className="font-cinzel font-black text-2xl" style={{ color, textShadow: `0 0 15px ${color}40` }}>
            {formatCurrency(entry.prize)}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { toast } = useToast();
  const { data: stats } = useGetLeaderboardStats();
  const { data: entries } = useListLeaderboard();
  const leaderboardActive = stats?.active ?? false;

  const top3 = (entries ?? []).filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

  const handleCopyCode = () => {
    navigator.clipboard.writeText("INVICTUS");
    toast({ title: "Copied!", description: "Use code INVICTUS on Stake.com" });
  };

  return (
    <div className="w-full font-outfit selection:bg-primary/30">

      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="relative pt-24 pb-24 overflow-hidden flex flex-col items-center justify-center min-h-[85vh]">
        <div className="absolute inset-0 z-0 opacity-[0.03] flex items-center justify-center pointer-events-none mt-10">
          <LaurelWreath color="#F5A800" className="w-[120vw] h-[120vw] max-w-[1200px] max-h-[1200px]" />
        </div>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-[1px] w-8 md:w-16 bg-gradient-to-r from-transparent to-primary/60" />
            <span className="font-cinzel text-xs md:text-sm font-bold uppercase tracking-[0.3em] text-primary">
              Fortune Favors The Unconquered
            </span>
            <div className="h-[1px] w-8 md:w-16 bg-gradient-to-l from-transparent to-primary/60" />
          </div>

          <h1
            className="font-black uppercase tracking-tighter leading-[0.85] mb-8"
            style={{ fontSize: "clamp(60px, 11vw, 110px)" }}
          >
            <span className="block text-white mb-2">Play And</span>
            <span className="block font-cinzel italic font-black gold-gradient-text pr-2 pb-2">Get Rewarded.</span>
          </h1>

          <p className="text-white/60 text-lg md:text-xl max-w-lg mb-12 leading-relaxed font-light">
            Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 mb-12 w-full sm:w-auto">
            <a
              href="https://stake.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full font-bold text-lg transition-all hover:scale-105"
              style={{ background: "linear-gradient(135deg, #1E88F0, #1475E1)", color: "#fff", boxShadow: "0 0 25px rgba(30,136,240,0.3)" }}
            >
              Sign Up on Stake
            </a>
            <Link href="/leaderboard">
              <button className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full border border-white/20 bg-white/5 font-bold text-lg transition-all hover:bg-white/10 hover:border-white/30 backdrop-blur-md">
                View Leaderboard <ChevronRight className="w-5 h-5" />
              </button>
            </Link>
          </div>

          <div className="relative group cursor-pointer inline-block mb-14">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full group-hover:bg-primary/30 transition-all duration-500" />
            {leaderboardActive ? (
              <div className="relative inline-flex items-center gap-3 px-6 py-3 rounded-full bg-[#0A0A0A]/80 border border-primary/30 backdrop-blur-md">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_rgba(245,168,0,1)]" />
                <span className="font-cinzel font-bold text-primary text-sm tracking-wider uppercase">
                  {stats?.totalPrizePool ? formatCurrency(stats.totalPrizePool) : "$2,000"} Monthly Leaderboard — Live Now
                </span>
              </div>
            ) : (
              <div className="relative inline-flex items-center gap-3 px-6 py-3 rounded-full bg-[#0A0A0A]/80 border border-red-500/30 backdrop-blur-md">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="font-cinzel font-bold text-red-400 text-sm tracking-wider uppercase">
                  {stats?.totalPrizePool ? formatCurrency(stats.totalPrizePool) : "$2,000"} Monthly Leaderboard — Inactive
                </span>
              </div>
            )}
          </div>

          {/* socials */}
          <div className="flex items-center gap-4">
            <a href="https://discord.gg/8KYsppsNmn" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-primary hover:border-primary/40 transition-all">
              <SiDiscord className="w-4 h-4" />
            </a>
            <a href="https://x.com/ljubicicleon" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-primary hover:border-primary/40 transition-all">
              <SiX className="w-4 h-4" />
            </a>
            <a href="https://www.instagram.com/ljubicicleonn/" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-primary hover:border-primary/40 transition-all">
              <SiInstagram className="w-4 h-4" />
            </a>
            <a href="https://kick.com/invictusleon" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50 hover:text-primary hover:border-primary/40 transition-all">
              <SiKick className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* ── LEADERBOARD PREVIEW ──────────────────────────── */}
      <section className="py-24 relative border-t border-white/5 bg-[#080808]">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
        <div className="absolute bottom-0 w-full h-[300px] bg-gradient-to-t from-primary/5 to-transparent pointer-events-none" />

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Crown className="w-4 h-4 text-primary" />
              <p className="font-cinzel text-sm font-bold uppercase tracking-[0.2em] text-primary">The Victory Streak</p>
              <Crown className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
              Current <span className="font-cinzel italic gold-gradient-text">Top 3</span>
            </h2>
          </div>

          {leaderboardActive && top3.length > 0 ? (
            <>
              <div className="flex flex-col md:flex-row gap-6 max-w-4xl mx-auto relative items-end mb-10">
                <LeaderboardCard entry={top3[1]} rank={1} color={MEDAL_COLORS[1]} height="md:h-[300px] h-auto min-h-[300px]" formatCurrency={formatCurrency} />
                <LeaderboardCard entry={top3[0]} rank={0} color={MEDAL_COLORS[0]} height="md:h-[340px] h-auto min-h-[300px]" isFirst formatCurrency={formatCurrency} />
                <LeaderboardCard entry={top3[2]} rank={2} color={MEDAL_COLORS[2]} height="md:h-[280px] h-auto min-h-[300px]" formatCurrency={formatCurrency} />
              </div>
              <div className="text-center">
                <Link href="/leaderboard">
                  <button className="inline-flex items-center gap-2 text-sm text-white/50 hover:text-primary transition-colors font-medium">
                    See full leaderboard <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>
            </>
          ) : (
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-6 mb-8">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex-1 glass-card rounded-2xl overflow-hidden min-h-[280px] flex flex-col items-center justify-center gap-2 p-6">
                  <span className="text-xs font-black tracking-widest text-white/20 font-cinzel">{RANK_LABELS[i]}</span>
                  <Trophy className="w-5 h-5 mt-1 text-white/10" />
                  <p className="text-white/20 text-sm font-semibold mt-1">—</p>
                  <p className="text-white/15 text-xs">No leaderboard active</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── BONUSES TEASER ───────────────────────────────── */}
      <section className="py-24 relative overflow-hidden bg-engraved">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#050505]/80 to-transparent" />

        <div className="container mx-auto px-4 md:px-6 max-w-5xl relative z-10">
          <div className="text-center mb-16">
            <p className="font-cinzel text-sm font-bold uppercase tracking-[0.2em] text-primary mb-4">Spoils of War</p>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
              Exclusive <span className="font-cinzel italic gold-gradient-text">Bonuses</span>
            </h2>
            <p className="text-white/50 mt-3 text-sm">
              Sign up with code <span className="font-bold text-white">INVICTUS</span> to unlock every perk below.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {[
              { icon: TrendingUp, big: "10%", title: "Weekly Lossback", desc: "Get 10% of your weekly losses back, every single week. A shield for your bankroll." },
              { icon: Gift, big: "🎁", title: "Giveaways", desc: "Regular cash and prize giveaways exclusive to the unconquered community." },
              { icon: Zap, big: "+", title: "& Much More", desc: "Extra bonuses, surprise drops, and high-stakes community events." },
            ].map((b, i) => (
              <div key={i} className="glass-card rounded-2xl p-8 flex flex-col relative group overflow-hidden">
                <div className="absolute -right-10 -top-10 opacity-5 group-hover:opacity-10 transition-opacity duration-500 rotate-12">
                  <LaurelWreath color="#F5A800" className="w-48 h-48" />
                </div>

                <div className="flex items-start justify-between mb-8 relative z-10">
                  <div className="w-14 h-14 rounded-full border border-primary/30 flex items-center justify-center bg-[#0A0A0A] shadow-[0_0_15px_rgba(245,168,0,0.15)] group-hover:scale-110 group-hover:border-primary/60 group-hover:shadow-[0_0_25px_rgba(245,168,0,0.3)] transition-all duration-300">
                    <b.icon className="w-6 h-6 text-primary" />
                  </div>
                  <span className="font-cinzel text-5xl font-black text-primary/80 drop-shadow-md">{b.big}</span>
                </div>

                <div className="relative z-10">
                  <div className="w-8 h-[2px] bg-primary/40 mb-5 group-hover:w-16 transition-all duration-300" />
                  <p className="font-black text-xl uppercase tracking-wide mb-3 text-white">{b.title}</p>
                  <p className="text-white/60 text-sm leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center">
            <a
              href="https://discord.gg/8KYsppsNmn"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-bold text-sm transition-all hover:scale-105"
              style={{ background: "rgba(245,168,0,0.12)", border: "1px solid rgba(245,168,0,0.35)", color: "#f5a800" }}
            >
              <Gift className="w-4 h-4" /> Claim via Discord Ticket
            </a>
          </div>
        </div>
      </section>

      {/* ── HOW TO START ────────────────────────────────── */}
      <section className="py-24 bg-[#080808] relative border-y border-white/5 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.02] pointer-events-none">
          <Swords className="w-[80vw] h-[80vw] text-white" strokeWidth={1} />
        </div>

        <div className="container mx-auto px-4 md:px-6 max-w-5xl relative z-10">
          <div className="text-center mb-16">
            <p className="font-cinzel text-sm font-bold uppercase tracking-[0.2em] text-primary mb-4">Path to Glory</p>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
              3 Steps to <span className="font-cinzel italic gold-gradient-text">Free Rewards</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 mt-8">
            {[
              { n: "I", title: "Visit Stake.com", desc: "Create a new account — it only takes a minute to join the ranks." },
              { n: "II", title: "Enter Your Code", desc: "Type the code below when signing up to claim your allegiance." },
              { n: "III", title: "Claim Rewards", desc: "Unlock lossback, giveaways & conquer the leaderboard." },
            ].map((s, i) => (
              <div key={i} className="relative rounded-2xl p-8 flex flex-col items-center text-center bg-white/[0.02] border border-white/10 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.03]">
                <div className="absolute -top-7 px-4 bg-[#080808]">
                  <div className="w-14 h-14 rounded-full border border-primary/40 flex items-center justify-center bg-[#0A0A0A] text-primary font-cinzel font-black text-xl shadow-[0_0_15px_rgba(245,168,0,0.2)]">
                    {s.n}
                  </div>
                </div>

                <div className="mt-8 w-full flex-1 flex flex-col">
                  <p className="font-black text-lg uppercase tracking-wide text-white mb-3">{s.title}</p>
                  <p className="text-white/60 text-sm leading-relaxed mb-8 flex-1">{s.desc}</p>

                  {i === 1 ? (
                    <button
                      onClick={handleCopyCode}
                      className="w-full mt-auto flex items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 hover:border-primary/50 transition-all"
                    >
                      <span className="font-cinzel font-black tracking-[0.15em] text-primary text-base">INVICTUS</span>
                      <Copy className="w-4 h-4 text-primary" />
                    </button>
                  ) : i === 0 ? (
                    <a
                      href="https://stake.com"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full mt-auto inline-flex items-center justify-center gap-2 py-3 text-sm font-bold text-white/40 group hover:text-primary transition-colors"
                    >
                      Open <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </a>
                  ) : (
                    <a
                      href="https://discord.gg/8KYsppsNmn"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full mt-auto inline-flex items-center justify-center gap-2 py-3 text-sm font-bold text-white/40 group hover:text-primary transition-colors"
                    >
                      Open a ticket <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── COMMUNITY CTA ────────────────────────────────── */}
      <section className="py-32 relative overflow-hidden flex flex-col items-center justify-center text-center">
        <div className="absolute inset-0 bg-medallion opacity-10 mix-blend-overlay" />
        <div className="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-primary/10 to-transparent pointer-events-none" />

        <div className="relative z-10 container mx-auto px-4 md:px-6 max-w-2xl">
          <Trophy className="w-16 h-16 text-primary mx-auto mb-8 opacity-90 drop-shadow-[0_0_15px_rgba(245,168,0,0.5)]" />
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-tight mb-6">
            Join the <span className="font-cinzel italic gold-gradient-text">Conquest</span>
          </h2>
          <p className="text-white/60 text-lg max-w-md mx-auto mb-10 leading-relaxed">
            Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
          </p>
          <a
            href="https://discord.gg/8KYsppsNmn"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-3 h-14 px-10 rounded-lg bg-[#5865F2] text-white font-bold text-lg transition-all hover:bg-[#4752C4] hover:shadow-[0_0_25px_rgba(88,101,242,0.4)] hover:-translate-y-1"
          >
            <SiDiscord className="w-5 h-5" />
            Join the Discord
          </a>
        </div>
      </section>

    </div>
  );
}
