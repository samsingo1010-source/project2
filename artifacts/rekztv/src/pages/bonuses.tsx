import { motion } from "framer-motion";
import stakeLogo from "@assets/stake-full.tLL7usOz_1781971184835.svg";
import { CalendarDays, Calendar, Percent, TrendingUp, MessageSquare, ArrowRight, DollarSign, Gift, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FadeUp, FadeIn, Stagger, StaggerItem } from "@/components/motion";

function CountUp({ target, duration = 2000 }: { target: number; duration?: number }) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.floor(eased * target));
            if (progress < 1) requestAnimationFrame(tick);
            else setValue(target);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, duration]);

  return <span ref={ref}>${value.toLocaleString()}</span>;
}

const bonuses = [
  {
    icon: CalendarDays,
    title: "Double Weekly Bonuses",
    description: "Your weekly Stake bonuses, doubled. $500 max cap.",
    badge: "2×",
    badgeClass: "bg-primary/20 text-primary border border-primary/30",
    iconBg: "bg-primary/10 border border-primary/20",
    iconColor: "text-primary",
  },
  {
    icon: Calendar,
    title: "Double Monthly Bonuses",
    description: "Every monthly bonus Stake sends you, doubled. $500 max cap.",
    badge: "2×",
    badgeClass: "bg-primary/20 text-primary border border-primary/30",
    iconBg: "bg-primary/10 border border-primary/20",
    iconColor: "text-primary",
  },
  {
    icon: Percent,
    title: "3.5% Deposit Bonus",
    description: "3.5% of your biggest deposit in the past 7 days — up to a $500 max cap.",
    badge: "3.5%",
    badgeClass: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
    iconBg: "bg-amber-500/10 border border-amber-500/20",
    iconColor: "text-amber-400",
  },
  {
    icon: RotateCcw,
    title: "10% Weekly Lossback",
    description: "Get 10% of your weekly losses back every week.",
    badge: "10%",
    badgeClass: "bg-rose-500/20 text-rose-400 border border-rose-500/30",
    iconBg: "bg-rose-500/10 border border-rose-500/20",
    iconColor: "text-rose-400",
  },
  {
    icon: TrendingUp,
    title: "Double Rank Up Rewards",
    description: "Hit a new rank? Your reward is doubled.",
    badge: "2×",
    badgeClass: "bg-purple-500/20 text-purple-400 border border-purple-500/30",
    iconBg: "bg-purple-500/10 border border-purple-500/20",
    iconColor: "text-purple-400",
  },
];

export default function Bonuses() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">

      {/* Header */}
      <FadeUp className="flex items-start justify-between mb-10 gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Gift className="w-7 h-7 text-primary" />
            <h1 className="text-3xl font-black tracking-tight">Exclusive Rewards</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            Sign up on Stake.com with code <strong className="text-foreground">rekz</strong> to unlock all of these rewards.
          </p>
        </div>
        <motion.a
          href="https://stake.com/?offer=rekz&c=3eo7TyQF"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-colors group shrink-0"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          <img src={stakeLogo} alt="Stake.com" className="h-4 opacity-80 group-hover:opacity-100 transition-opacity" />
          <span className="text-xs text-muted-foreground group-hover:text-primary transition-colors font-medium">
            Use code <strong className="text-foreground">rekz</strong>
          </span>
        </motion.a>
      </FadeUp>

      {/* Total Given Away */}
      <FadeUp delay={0.05} className="mb-10">
        <motion.div
          className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.04] overflow-hidden"
          whileHover={{ borderColor: "rgba(245,158,11,0.4)", boxShadow: "0 0 32px rgba(245,158,11,0.07)" }}
          transition={{ duration: 0.3 }}
        >
          <div className="px-5 py-4 border-b border-amber-500/15 flex items-center gap-2.5">
            <DollarSign className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-sm text-amber-400">Total Given Away</h2>
          </div>
          <div className="px-5 py-6 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6 text-amber-400" />
            </div>
            <div className="text-center sm:text-left">
              <div className="text-4xl font-black tabular-nums text-amber-400">
                <CountUp target={50000} duration={2200} />
                <span className="text-amber-300/80">+</span>
              </div>
              <p className="text-muted-foreground text-sm mt-1">
                Paid out to rekztv community members through bonuses, leaderboard prizes, and giveaways.
              </p>
            </div>
          </div>
        </motion.div>
      </FadeUp>

      {/* Bonus Cards */}
      <Stagger className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10" staggerChildren={0.09}>
        {bonuses.map(({ icon: Icon, title, description, badge, badgeClass, iconBg, iconColor }) => (
          <StaggerItem key={title}>
            <motion.div
              className="relative rounded-2xl border border-white/10 bg-white/3 p-5 flex flex-col gap-4 h-full"
              whileHover={{
                borderColor: "rgba(255,255,255,0.2)",
                backgroundColor: "rgba(255,255,255,0.05)",
                y: -3,
              }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg} ${iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-xs font-black px-2.5 py-0.5 rounded-full ${badgeClass}`}>{badge}</span>
              </div>
              <div>
                <h3 className="text-base font-bold mb-1 leading-tight">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
              </div>
            </motion.div>
          </StaggerItem>
        ))}
      </Stagger>

      {/* How to Claim */}
      <FadeUp delay={0.1}>
        <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] overflow-hidden">
          <div className="px-5 py-4 border-b border-primary/10 flex items-center gap-2.5">
            <MessageSquare className="w-4 h-4 text-primary" />
            <h2 className="font-bold text-sm text-primary">How to Claim</h2>
          </div>
          <div className="p-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground font-semibold mb-1">Signed up with <strong>rekz</strong>?</p>
              <p className="text-sm text-muted-foreground">
                Join the Discord and open a ticket — our team will verify your account and apply your rewards.
              </p>
            </div>
            <motion.a
              href="https://discord.gg/GGE2bxRkCB"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary/10 border border-primary/30 text-primary font-bold hover:bg-primary/20 hover:border-primary/50 transition-colors shrink-0 text-sm"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              Join Discord &amp; Open a Ticket
              <ArrowRight className="w-4 h-4" />
            </motion.a>
          </div>
        </div>
      </FadeUp>

    </div>
  );
}
