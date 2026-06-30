import { Link } from "wouter";
import { motion } from "framer-motion";
import { Copy, ChevronRight, Trophy, Gift, Crown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { SiDiscord, SiX, SiKick } from "react-icons/si";
import { useGetLeaderboardStats, useListLeaderboard } from "@workspace/api-client-react";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781970607146.svg";
import logoSrc from "@assets/Rekz_1781970501715.png";
import { LEADERBOARD_ACTIVE } from "@/lib/leaderboard-config";
import { FadeUp, FadeIn, Stagger, StaggerItem } from "@/components/motion";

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
    navigator.clipboard.writeText("rekz");
    toast({ title: "Copied!", description: "Use code rekz on Stake.com" });
  };

  return (
    <div className="w-full">

      {/* ── HERO ─────────────────────────────────────────── */}
      <section className="relative pt-20 pb-12 md:pt-28 md:pb-16 overflow-hidden">
        <div className="container mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">

          {/* headline */}
          <motion.h1
            className="text-6xl md:text-8xl lg:text-9xl font-black uppercase tracking-tighter leading-none mb-4"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            Compete.<br />
            <motion.span
              className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-sky-300 to-primary"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            >
              Get Paid.
            </motion.span>
          </motion.h1>

          <motion.p
            className="text-muted-foreground text-lg md:text-xl max-w-lg mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            Join rekztv's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize.
          </motion.p>

          {/* CTAs */}
          <motion.div
            className="flex flex-col sm:flex-row gap-3 mb-4"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.a
              href="https://stake.com/?offer=rekz&c=3eo7TyQF"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-lg bg-primary text-primary-foreground font-bold text-lg hover:bg-primary/90 transition-colors"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              <img src={stakeLogo} alt="Stake" className="h-5 brightness-0 invert" />
              Sign Up on Stake
            </motion.a>
            <Link href="/leaderboard">
              <motion.button
                className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-lg border border-white/15 bg-white/5 font-bold text-lg hover:bg-white/10 hover:border-white/25 transition-colors"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
              >
                View Leaderboard <ChevronRight className="w-5 h-5" />
              </motion.button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.55 }}
          >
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
          </motion.div>

          {/* socials */}
          <Stagger className="flex items-center gap-4 mt-10" delayChildren={0.6} staggerChildren={0.1}>
            {[
              { href: "https://discord.gg/GGE2bxRkCB", icon: <SiDiscord className="w-4 h-4" />, label: "Discord" },
              { href: "https://x.com/rekztvkick",       icon: <SiX className="w-4 h-4" />,       label: "X" },
              { href: "https://kick.com/rekztv",         icon: <SiKick className="w-5 h-5" />,    label: "Kick" },
            ].map(({ href, icon, label }) => (
              <StaggerItem key={label}>
                <motion.a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
                  whileHover={{ scale: 1.15, rotate: 5 }}
                  whileTap={{ scale: 0.9 }}
                >
                  {icon}
                </motion.a>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ── LEADERBOARD PREVIEW ──────────────────────────── */}
      <section className="py-20" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.55) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6">
          <FadeUp className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Live Rankings</p>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
              Current <span className="text-primary">Top 3</span>
            </h2>
          </FadeUp>

          {LEADERBOARD_ACTIVE && top3.length > 0 ? (
            <>
              <Stagger className="flex flex-col sm:flex-row gap-4 max-w-3xl mx-auto mb-8" staggerChildren={0.1}>
                {top3.map((entry, i) => (
                  <StaggerItem key={entry.id} className="flex-1">
                    <motion.div
                      className="rounded-2xl overflow-hidden h-full"
                      style={{
                        background: i === 0
                          ? "linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(245,158,11,0.03) 100%)"
                          : "hsl(var(--card))",
                        border: `1px solid ${MEDAL_COLORS[i]}40`,
                        boxShadow: i === 0 ? `0 0 32px ${MEDAL_COLORS[0]}25` : undefined,
                      }}
                      whileHover={{ y: -4, boxShadow: `0 8px 32px ${MEDAL_COLORS[i]}30` }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, transparent, ${MEDAL_COLORS[i]}, transparent)` }} />
                      <div className="p-5 flex flex-col items-center text-center gap-1">
                        <span className="text-xs font-black tracking-widest" style={{ color: MEDAL_COLORS[i] }}>{RANK_LABELS[i]}</span>
                        <Crown className="w-5 h-5 mt-1" style={{ color: MEDAL_COLORS[i] }} />
                        <p className="font-bold text-lg mt-1 truncate w-full">{entry.username}</p>
                        <p className="text-muted-foreground text-xs">{formatCurrency(entry.wagered)} wagered</p>
                        <p className="font-black text-xl mt-1" style={{ color: MEDAL_COLORS[i] }}>{formatCurrency(entry.prize)}</p>
                      </div>
                    </motion.div>
                  </StaggerItem>
                ))}
              </Stagger>
              <FadeIn className="text-center">
                <Link href="/leaderboard">
                  <button className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium">
                    See full leaderboard <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
              </FadeIn>
            </>
          ) : (
            <Stagger className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-4 mb-8" staggerChildren={0.1}>
              {[0, 1, 2].map((i) => (
                <StaggerItem key={i} className="flex-1">
                  <div className="rounded-2xl overflow-hidden border border-white/8 h-full" style={{ background: "hsl(var(--card))" }}>
                    <div className="h-0.5 w-full bg-white/5" />
                    <div className="p-5 flex flex-col items-center text-center gap-2">
                      <span className="text-xs font-black tracking-widest text-muted-foreground/40">{RANK_LABELS[i]}</span>
                      <Trophy className="w-5 h-5 mt-1 text-muted-foreground/20" />
                      <p className="text-muted-foreground/30 text-sm font-semibold mt-1">—</p>
                      <p className="text-muted-foreground/25 text-xs">No leaderboard active</p>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      </section>

      {/* ── BONUSES TEASER ───────────────────────────────── */}
      <section className="py-20 relative">
        <div className="container mx-auto px-4 md:px-6">
          <FadeUp className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Perks</p>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
              Exclusive <span className="text-primary">Bonuses</span>
            </h2>
            <p className="text-muted-foreground mt-2 text-sm">Only available when you sign up with code <strong className="text-foreground">rekz</strong>.</p>
          </FadeUp>

          <Stagger className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto mb-8" staggerChildren={0.08}>
            {[
              { label: "Double Weekly Bonuses",  value: "2×",   color: "text-primary",      bg: "bg-primary/10 border-primary/20" },
              { label: "Double Monthly Bonuses", value: "2×",   color: "text-primary",      bg: "bg-primary/10 border-primary/20" },
              { label: "Deposit Bonus",          value: "3.5%", color: "text-yellow-400",   bg: "bg-yellow-500/10 border-yellow-500/20" },
              { label: "Double Rank Up Rewards", value: "2×",   color: "text-purple-400",   bg: "bg-purple-500/10 border-purple-500/20" },
            ].map(({ label, value, color, bg }) => (
              <StaggerItem key={label}>
                <motion.div
                  className={`rounded-xl border p-4 flex flex-col items-center text-center gap-2 ${bg} h-full`}
                  whileHover={{ scale: 1.05, y: -3 }}
                  transition={{ duration: 0.2 }}
                >
                  <span className={`text-2xl font-black ${color}`}>{value}</span>
                  <span className="text-xs text-muted-foreground font-medium leading-tight">{label}</span>
                </motion.div>
              </StaggerItem>
            ))}
          </Stagger>

          <FadeIn className="text-center">
            <Link href="/rewards">
              <button className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors font-medium">
                <Gift className="w-4 h-4" /> See all bonuses <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </FadeIn>
        </div>
      </section>

      {/* ── REFERRAL CODE ────────────────────────────────── */}
      <section className="py-20" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.55) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6">
          <FadeUp>
            <motion.div
              className="max-w-3xl mx-auto rounded-2xl p-8 md:p-12 flex flex-col md:flex-row items-center gap-8 justify-between relative overflow-hidden"
              style={{
                background: "radial-gradient(ellipse at top left, rgba(59,130,246,0.12) 0%, rgba(10,15,30,0.45) 100%)",
                border: "1px solid rgba(59,130,246,0.25)",
                boxShadow: "0 0 48px rgba(59,130,246,0.08)",
              }}
              whileHover={{ boxShadow: "0 0 64px rgba(59,130,246,0.14)" }}
              transition={{ duration: 0.4 }}
            >
              <div className="h-0.5 w-full absolute top-0 left-0" style={{ background: "linear-gradient(90deg, transparent, #3b82f6, transparent)" }} />
              <div className="text-center md:text-left">
                <h2 className="text-2xl md:text-3xl font-black mb-1">Enter with code <span className="text-primary">rekz</span></h2>
                <p className="text-muted-foreground text-sm">New Stake.com accounts only. Unlocks all bonuses + monthly competition entry.</p>
              </div>
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div className="flex items-center">
                  <div className="h-12 px-6 bg-black/50 border border-r-0 border-white/10 flex items-center justify-center text-lg font-bold tracking-widest text-primary rounded-l-lg">
                    rekz
                  </div>
                  <Button onClick={handleCopyCode} className="h-12 rounded-l-none rounded-r-lg">
                    <Copy className="w-4 h-4 mr-2" /> Copy
                  </Button>
                </div>
                <a href="https://stake.com/?offer=rekz&c=3eo7TyQF" target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-primary transition-colors underline underline-offset-4">
                  Open Stake.com
                </a>
              </div>
            </motion.div>
          </FadeUp>
        </div>
      </section>

      {/* ── COMMUNITY CTA ────────────────────────────────── */}
      <section className="py-24 relative">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <FadeUp>
            <motion.img
              src={logoSrc}
              alt="rekztv"
              className="w-16 h-16 rounded-full mx-auto mb-6 ring-2 ring-primary/30 ring-offset-2 ring-offset-background"
              initial={{ scale: 0.7, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ scale: 1.08, rotate: -3 }}
            />
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight mb-3">
              Join the <span className="text-primary">Community</span>
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto mb-8 text-sm">
              Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
            </p>
            <motion.a
              href="https://discord.gg/GGE2bxRkCB"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-3 h-14 px-8 rounded-lg bg-[#5865F2] text-white font-bold text-lg hover:bg-[#4752c4] transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
            >
              <SiDiscord className="w-5 h-5" />
              Join the Discord
            </motion.a>
          </FadeUp>
        </div>
      </section>

    </div>
  );
}
