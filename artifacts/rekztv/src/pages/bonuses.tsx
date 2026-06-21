import stakeLogo from "@assets/stake-full.tLL7usOz_1781971184835.svg";
import { CalendarDays, Calendar, Percent, TrendingUp, MessageSquare, ArrowRight, DollarSign } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

  return (
    <span ref={ref}>
      ${value.toLocaleString()}
    </span>
  );
}

const MONEY_ICONS = ["💰", "💵", "💸", "🪙", "💎", "💵", "💰", "💸"];

function FloatingMoney() {
  const coins = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    icon: MONEY_ICONS[i % MONEY_ICONS.length],
    left: `${4 + (i * 5.4) % 92}%`,
    delay: `${(i * 0.35) % 4}s`,
    duration: `${3.2 + (i * 0.28) % 2.2}s`,
    size: i % 4 === 0 ? "text-3xl" : i % 4 === 1 ? "text-xl" : i % 4 === 2 ? "text-lg" : "text-sm",
    opacity: i % 4 === 0 ? 0.35 : i % 4 === 1 ? 0.25 : i % 4 === 2 ? 0.18 : 0.12,
    drift: i % 2 === 0 ? "floatUpLeft" : "floatUpRight",
    spin: i % 3 === 0 ? "spinSlow" : "none",
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <style>{`
        @keyframes floatUpLeft {
          0%   { transform: translateY(0) translateX(0) scale(1) rotate(0deg); opacity: 0; }
          8%   { opacity: 1; }
          50%  { transform: translateY(-55%) translateX(-18px) scale(0.95) rotate(-8deg); }
          85%  { opacity: 0.5; }
          100% { transform: translateY(-115%) translateX(-6px) scale(0.7) rotate(-14deg); opacity: 0; }
        }
        @keyframes floatUpRight {
          0%   { transform: translateY(0) translateX(0) scale(1) rotate(0deg); opacity: 0; }
          8%   { opacity: 1; }
          50%  { transform: translateY(-55%) translateX(18px) scale(0.95) rotate(8deg); }
          85%  { opacity: 0.5; }
          100% { transform: translateY(-115%) translateX(6px) scale(0.7) rotate(14deg); opacity: 0; }
        }
      `}</style>
      {coins.map((c) => (
        <span
          key={c.id}
          className="absolute bottom-0 select-none"
          style={{
            left: c.left,
            opacity: c.opacity,
            animation: `${c.drift} ${c.duration} ${c.delay} ease-in-out infinite`,
            fontSize: c.size === "text-3xl" ? "1.875rem" : c.size === "text-xl" ? "1.25rem" : c.size === "text-lg" ? "1.125rem" : "0.875rem",
          }}
        >
          {c.icon}
        </span>
      ))}
    </div>
  );
}

const bonuses = [
  {
    icon: CalendarDays,
    title: "Double Weekly Bonuses",
    description: "Your weekly Stake bonuses, doubled. Automatically.",
    badge: "2×",
    accentColor: "#3b82f6",
    accentColorMuted: "rgba(59,130,246,0.12)",
    borderGlow: "rgba(59,130,246,0.35)",
    badgeClass: "bg-primary/20 text-primary border border-primary/30",
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
  },
  {
    icon: Calendar,
    title: "Double Monthly Bonuses",
    description: "Every monthly bonus Stake sends you, doubled.",
    badge: "2×",
    accentColor: "#3b82f6",
    accentColorMuted: "rgba(59,130,246,0.12)",
    borderGlow: "rgba(59,130,246,0.35)",
    badgeClass: "bg-primary/20 text-primary border border-primary/30",
    iconBg: "bg-primary/10",
    iconColor: "text-primary",
  },
  {
    icon: Percent,
    title: "3.5% Deposit Bonus",
    description: "Instant 3.5% added to every deposit you make.",
    badge: "3.5%",
    accentColor: "#eab308",
    accentColorMuted: "rgba(234,179,8,0.10)",
    borderGlow: "rgba(234,179,8,0.35)",
    badgeClass: "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30",
    iconBg: "bg-yellow-500/10",
    iconColor: "text-yellow-400",
  },
  {
    icon: TrendingUp,
    title: "Double Rank Up Rewards",
    description: "Hit a new rank? Your reward is doubled.",
    badge: "2×",
    accentColor: "#a855f7",
    accentColorMuted: "rgba(168,85,247,0.10)",
    borderGlow: "rgba(168,85,247,0.35)",
    badgeClass: "bg-purple-500/20 text-purple-400 border border-purple-500/30",
    iconBg: "bg-purple-500/10",
    iconColor: "text-purple-400",
  },
];

export default function Bonuses() {
  return (
    <div className="w-full pb-24">
      {/* Header */}
      <div className="pt-12 pb-12" style={{ background: "linear-gradient(180deg, rgba(10,15,30,0.6) 0%, rgba(10,15,30,0.2) 100%)", backdropFilter: "blur(2px)" }}>
        <div className="container mx-auto px-4 md:px-6 text-center">
          <a
            href="https://stake.com/?c=rekztv"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary/5 transition-all group"
          >
            <img src={stakeLogo} alt="Stake.com" className="h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
            <span className="text-xs text-muted-foreground group-hover:text-primary transition-colors font-medium">
              Use code <strong className="text-foreground">rekztv</strong>
            </span>
          </a>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter mb-3">
            Exclusive <span className="text-primary">Rewards</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Sign up on Stake.com with code{" "}
            <strong className="text-foreground">rekztv</strong> to unlock all of
            these rewards automatically.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 mt-12">

        {/* Total Given Away */}
        <div
          className="mt-12 max-w-2xl mx-auto rounded-2xl overflow-hidden relative"
          style={{
            background: "radial-gradient(ellipse at 50% 0%, rgba(234,179,8,0.22) 0%, rgba(234,179,8,0.06) 50%, transparent 75%), hsl(var(--card))",
            border: "2px solid rgba(234,179,8,0.55)",
            boxShadow: "0 0 60px 0 rgba(234,179,8,0.25), inset 0 0 60px 0 rgba(234,179,8,0.05)",
          }}
        >
          <style>{`
            @keyframes floatUp {
              0%   { transform: translateY(0)   scale(1);   opacity: 0; }
              10%  { opacity: 1; }
              80%  { opacity: 0.6; }
              100% { transform: translateY(-110px) scale(0.7); opacity: 0; }
            }
          `}</style>

          <FloatingMoney />

          <div
            className="h-1 w-full"
            style={{ background: "linear-gradient(90deg, transparent, #eab308 30%, #fde047 50%, #eab308 70%, transparent)" }}
          />

          <div className="relative z-10 p-8 text-center flex flex-col items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-yellow-500/15 border border-yellow-500/25 flex items-center justify-center">
              <DollarSign className="w-7 h-7 text-yellow-400" />
            </div>

            <p className="text-sm font-semibold uppercase tracking-widest text-yellow-500/70">
              Total Given Away
            </p>

            <div className="text-6xl md:text-7xl font-black tabular-nums text-yellow-400" style={{ textShadow: "0 0 40px rgba(234,179,8,0.5)" }}>
              <CountUp target={50000} duration={2200} />
              <span className="text-yellow-300/80">+</span>
            </div>

            <p className="text-muted-foreground text-sm max-w-sm">
              Paid out to rekztv community members through bonuses, leaderboard prizes, and giveaways.
            </p>
          </div>

          <div
            className="h-0.5 w-full"
            style={{ background: "linear-gradient(90deg, transparent, rgba(234,179,8,0.4), transparent)" }}
          />
        </div>

        {/* Exclusive Bonuses subheader */}
        <div className="mt-12 max-w-6xl mx-auto flex items-center gap-4">
          <div className="flex-1 h-px bg-white/8" />
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground/60 whitespace-nowrap">
            Exclusive Bonuses
          </p>
          <div className="flex-1 h-px bg-white/8" />
        </div>

        {/* Bonus Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-6xl mx-auto mt-6">
          {bonuses.map(
            ({
              icon: Icon,
              title,
              description,
              badge,
              accentColor,
              accentColorMuted,
              borderGlow,
              badgeClass,
              iconBg,
              iconColor,
            }) => (
              <div
                key={title}
                className="relative rounded-2xl overflow-hidden flex flex-col"
                style={{
                  background: `radial-gradient(ellipse at top left, ${accentColorMuted} 0%, transparent 60%), hsl(var(--card))`,
                  border: `1px solid ${borderGlow}`,
                  boxShadow: `0 0 24px 0 ${borderGlow}`,
                }}
              >
                <div
                  className="h-0.5 w-full"
                  style={{ background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)` }}
                />
                <div className="p-6 flex flex-col gap-4 flex-1">
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg} ${iconColor}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className={`text-sm font-black px-2.5 py-0.5 rounded-full ${badgeClass}`}>{badge}</span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-base font-bold mb-2 leading-tight">{title}</h2>
                    <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
                  </div>
                </div>
              </div>
            )
          )}
        </div>

        {/* Claim section */}
        <div
          className="mt-12 max-w-2xl mx-auto rounded-2xl overflow-hidden"
          style={{
            background: "radial-gradient(ellipse at top, rgba(59,130,246,0.08) 0%, transparent 70%), hsl(var(--card))",
            border: "1px solid rgba(59,130,246,0.25)",
            boxShadow: "0 0 32px 0 rgba(59,130,246,0.15)",
          }}
        >
          <div
            className="h-0.5 w-full"
            style={{
              background: "linear-gradient(90deg, transparent, #3b82f6, transparent)",
            }}
          />
          <div className="p-8 text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">How to Claim</h3>
              <p className="text-muted-foreground text-sm">
                Signed up with <strong className="text-foreground">rekztv</strong>? Join the Discord and open a ticket.
              </p>
            </div>
            <a
              href="https://discord.gg/GGE2bxRkCB"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-colors"
            >
              Join Discord &amp; Open a Ticket
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
