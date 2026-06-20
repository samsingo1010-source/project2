import stakeLogo from "@assets/stake-full.tLL7usOz_1781971184835.svg";
import { Gift, Calendar, CalendarDays, Percent } from "lucide-react";

const bonuses = [
  {
    icon: CalendarDays,
    title: "Double Weekly Bonuses",
    description:
      "Get double the weekly bonus rewards every week when you sign up with code rekztv. Your weekly bonuses are automatically doubled — no extra steps required.",
    badge: "2×",
    badgeColor: "from-primary/30 to-primary/10 border-primary/30 text-primary",
    iconColor: "text-primary",
    highlight: "bg-primary/5 border-primary/20",
  },
  {
    icon: Calendar,
    title: "Double Monthly Bonuses",
    description:
      "Every monthly bonus Stake gives you is doubled when you're under the rekztv referral code. Stack your monthly rewards and maximise your bankroll each calendar month.",
    badge: "2×",
    badgeColor: "from-primary/30 to-primary/10 border-primary/30 text-primary",
    iconColor: "text-primary",
    highlight: "bg-primary/5 border-primary/20",
  },
  {
    icon: Percent,
    title: "3.5% Deposit Bonus",
    description:
      "Receive an instant 3.5% bonus on every deposit you make. The more you deposit, the more free bonus funds you get — credited straight to your Stake balance.",
    badge: "3.5%",
    badgeColor: "from-yellow-500/20 to-yellow-500/5 border-yellow-500/30 text-yellow-400",
    iconColor: "text-yellow-400",
    highlight: "bg-yellow-500/5 border-yellow-500/20",
  },
];

export default function Bonuses() {
  return (
    <div className="w-full pb-24">
      {/* Header */}
      <div className="bg-card border-b border-white/5 pt-12 pb-12">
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
            Exclusive <span className="text-primary">Bonuses</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            Sign up on Stake.com with code <strong className="text-foreground">rekztv</strong> to unlock all of these bonuses automatically.
          </p>
        </div>
      </div>

      {/* Bonus Cards */}
      <div className="container mx-auto px-4 md:px-6 mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {bonuses.map(({ icon: Icon, title, description, badge, badgeColor, iconColor, highlight }) => (
            <div
              key={title}
              className={`relative rounded-xl border ${highlight} p-6 flex flex-col gap-4 backdrop-blur-sm`}
            >
              {/* Badge */}
              <div className={`absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-xs font-black bg-gradient-to-br border ${badgeColor}`}>
                {badge}
              </div>

              {/* Icon */}
              <div className={`w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center ${iconColor}`}>
                <Icon className="w-6 h-6" />
              </div>

              {/* Content */}
              <div>
                <h2 className="text-lg font-bold mb-2">{title}</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-14 text-center">
          <p className="text-muted-foreground mb-4 text-sm">Ready to claim your bonuses?</p>
          <a
            href="https://stake.com/?c=rekztv"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-colors"
          >
            <Gift className="w-4 h-4" />
            Sign up with code rekztv
          </a>
        </div>
      </div>
    </div>
  );
}
