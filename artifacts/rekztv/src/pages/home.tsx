import { Link } from "wouter";
import { Copy, ChevronRight, Trophy, Flame, Gift, Crown, ArrowRight, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { SiDiscord, SiX, SiKick } from "react-icons/si";
import { useGetLeaderboardStats, useListLeaderboard } from "@workspace/api-client-react";
import logoSrc from "@assets/fd70e1c3-2994-4a3e-880a-80b4d4fc3c7c-fullsize_1783247806320.webp";
import { LEADERBOARD_ACTIVE } from "@/lib/leaderboard-config";

const MEDAL_COLORS = ["#F59E0B", "#94A3B8", "#CD7C2F"];
const RANK_LABELS = ["1ST", "2ND", "3RD"];

export default function Home() {
  const { toast } = useToast();
  const { data: stats } = useGetLeaderboardStats();
  const { data: entries } = useListLeaderboard();

  const top3 = (entries ?? []).filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);

  const formatCurrency = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

  const handleCopyCode = () => {
    navigator.clipboard.writeText("VinnyVH");
    toast({ title: "Copied!", description: "Use code VinnyVH on Gamba.com" });
  };

  return (
    <div className="w-full">

      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="relative pt-20 pb-12 md:pt-28 md:pb-16 overflow-hidden">
        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">

          {/* headline */}
          <h1 className="font-black uppercase tracking-tighter leading-none mb-4" style={{ fontSize: "clamp(60px, 11vw, 104px)", lineHeight: 0.88 }}>
            <span className="block" style={{
              background: "linear-gradient(180deg, #F5A800 0%, #ffb300 45%, #e08000 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: "drop-shadow(0 0 35px rgba(245,168,0,0.80))",
            }}>
              Compete.
            </span>
            <span className="block" style={{
              background: "linear-gradient(180deg, #ffffff 30%, rgba(255,255,255,0.65) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              Get Paid.
            </span>
          </h1>

          <p className="text-muted-foreground text-lg md:text-xl max-w-lg mb-10 leading-relaxed">
            Join VinnyVH's exclusive Gamba.com wager race. The more you play, the higher you climb — and the bigger your prize.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <a
              href="https://gamba.com/?c=VinnyVH"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full font-bold text-lg transition-all hover:scale-105"
              style={{
                background: "linear-gradient(135deg, #F5A800, #e08000)",
                color: "#000",
                boxShadow: "0 4px 30px rgba(245,168,0,0.55), 0 0 60px rgba(245,168,0,0.20)",
              }}
            >
              Sign Up on Gamba
            </a>
            <Link href="/leaderboard">
              <button className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full border border-white/15 bg-white/5 font-bold text-lg hover:bg-white/10 hover:border-white/25 transition-all">
                View Leaderboard <ChevronRight className="w-5 h-5" />
              </button>
            </Link>
          </div>

          {LEADERBOARD_ACTIVE ? (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-14 mt-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              $5,000 Monthly Leaderboard — Live Now
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/25 text-red-400 text-sm font-semibold mb-14 mt-4">
              <span className="relative flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
              </span>
              $5,000 Monthly Leaderboard — Inactive
            </div>
          )}

          {/* socials */}
          <div className="flex items-center gap-4 mt-10">
            <a href="https://discord.gg/8KYsppsNmn" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-all">
              <SiDiscord className="w-4 h-4" />
            </a>
            <a href="https://x.com/realvinnyvh" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-all">
              <SiX className="w-4 h-4" />
            </a>
            <a href="https://kick.com/VinnyVH" target="_blank" rel="noreferrer" className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-all">
              <SiKick className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* ── LEADERBOARD PREVIEW ──────────────────────────── */}
      <section className="py-20" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.55) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Live Rankings</p>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
              Current <span className="text-primary">Top 3</span>
            </h2>
          </div>

          {LEADERBOARD_ACTIVE && top3.length > 0 ? (
            <>
              <div className="flex flex-col sm:flex-row gap-4 max-w-3xl mx-auto mb-8">
                {top3.map((entry, i) => (
                  <div
                    key={entry.id}
                    className="flex-1 rounded-2xl overflow-hidden"
                    style={{
                      background: i === 0
                        ? "linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(245,158,11,0.03) 100%)"
                        : "hsl(var(--card))",
                      border: `1px solid ${MEDAL_COLORS[i]}40`,
                      boxShadow: i === 0 ? `0 0 32px ${MEDAL_COLORS[0]}25` : undefined,
                    }}
                  >
                    <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, transparent, ${MEDAL_COLORS[i]}, transparent)` }} />
                    <div className="p-5 flex flex-col items-center text-center gap-1">
                      <span className="text-xs font-black tracking-widest" style={{ color: MEDAL_COLORS[i] }}>{RANK_LABELS[i]}</span>
                      <Crown className="w-5 h-5 mt-1" style={{ color: MEDAL_COLORS[i] }} />
                      <p className="font-bold text-lg mt-1 truncate w-full">{entry.username}</p>
                      <p className="text-muted-foreground text-xs">{formatCurrency(entry.wagered)} wagered</p>
                      <p className="font-black text-xl mt-1" style={{ color: MEDAL_COLORS[i] }}>{formatCurrency(entry.prize)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-center">
                <Link href="/leaderboard">
                  <button className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium">
                    See full leaderboard <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </div>
            </>
          ) : (
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-4 mb-8">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="flex-1 rounded-2xl overflow-hidden border border-white/8"
                  style={{ background: "hsl(var(--card))" }}
                >
                  <div className="h-0.5 w-full bg-white/5" />
                  <div className="p-5 flex flex-col items-center text-center gap-2">
                    <span className="text-xs font-black tracking-widest text-muted-foreground/40">{RANK_LABELS[i]}</span>
                    <Trophy className="w-5 h-5 mt-1 text-muted-foreground/20" />
                    <p className="text-muted-foreground/30 text-sm font-semibold mt-1">—</p>
                    <p className="text-muted-foreground/25 text-xs">No leaderboard active</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── BONUSES TEASER ───────────────────────────────── */}
      <section className="py-20 relative">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Perks</p>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
              Exclusive <span className="text-primary">Bonuses</span>
            </h2>
            <p className="text-muted-foreground mt-2 text-sm">Only available when you sign up with code <strong className="text-foreground">VinnyVH</strong>.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto mb-8">
            {[
              { label: "Double Weekly Bonuses", value: "2×", color: "text-primary", bg: "bg-primary/10 border-primary/20" },
              { label: "Double Monthly Bonuses", value: "2×", color: "text-primary", bg: "bg-primary/10 border-primary/20" },
              { label: "Deposit Bonus", value: "3.5%", color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/20" },
              { label: "Double Rank Up Rewards", value: "2×", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className={`rounded-xl border p-4 flex flex-col items-center text-center gap-2 ${bg}`}>
                <span className={`text-2xl font-black ${color}`}>{value}</span>
                <span className="text-xs text-muted-foreground font-medium leading-tight">{label}</span>
              </div>
            ))}
          </div>

          <div className="text-center">
            <a
              href="https://gamba.com/?c=VinnyVH"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium"
            >
              <Gift className="w-4 h-4" /> Claim on Gamba.com <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* ── REFERRAL CODE ────────────────────────────────── */}
      <section className="py-20" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.55) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6">
          <div
            className="max-w-3xl mx-auto rounded-2xl p-8 md:p-12 flex flex-col md:flex-row items-center gap-8 justify-between relative overflow-hidden"
            style={{
              background: "radial-gradient(ellipse at top left, rgba(245,168,0,0.12) 0%, rgba(10,8,4,0.45) 100%)",
              border: "1px solid rgba(245,168,0,0.25)",
              boxShadow: "0 0 48px rgba(245,168,0,0.08)",
            }}
          >
            <div className="h-0.5 w-full absolute top-0 left-0" style={{ background: "linear-gradient(90deg, transparent, #f5a800, transparent)" }} />
            <div className="text-center md:text-left">
              <h2 className="text-2xl md:text-3xl font-black mb-1">Enter with code <span className="text-primary">VinnyVH</span></h2>
              <p className="text-muted-foreground text-sm">New Gamba.com accounts only. Unlocks all bonuses + monthly competition entry.</p>
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="flex items-center">
                <div className="h-12 px-6 bg-black/50 border border-r-0 border-white/10 flex items-center justify-center text-lg font-bold tracking-widest text-primary rounded-l-lg">
                  VinnyVH
                </div>
                <Button onClick={handleCopyCode} className="h-12 rounded-l-none rounded-r-lg">
                  <Copy className="w-4 h-4 mr-2" /> Copy
                </Button>
              </div>
              <a href="https://gamba.com/?c=VinnyVH" target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-primary transition-colors underline underline-offset-4">
                Open Gamba.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── COMMUNITY CTA ────────────────────────────────── */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <img src={logoSrc} alt="VinnyVH" className="w-16 h-16 rounded-full mx-auto mb-6 ring-2 ring-primary/30 ring-offset-2 ring-offset-background" />
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight mb-3">
            Join the <span className="text-primary">Community</span>
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto mb-8 text-sm">
            Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
          </p>
          <a
            href="https://discord.gg/8KYsppsNmn"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-3 h-14 px-8 rounded-lg bg-[#5865F2] text-white font-bold text-lg hover:bg-[#4752c4] transition-all hover:scale-105"
          >
            <SiDiscord className="w-5 h-5" />
            Join the Discord
          </a>
        </div>
      </section>

    </div>
  );
}
