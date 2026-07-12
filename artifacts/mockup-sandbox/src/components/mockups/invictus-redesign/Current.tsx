import './_group.css';
import { Copy, ChevronRight, Trophy, Gift, Crown, ArrowRight, TrendingUp, Zap } from 'lucide-react';

const MEDAL_COLORS = ['#F59E0B', '#94A3B8', '#CD7C2F'];
const RANK_LABELS = ['1ST', '2ND', '3RD'];
const top3 = [
  { id: 1, username: 'ShadowWolf88', wagered: 184200, prize: 1000 },
  { id: 2, username: 'CryptoKing_', wagered: 122400, prize: 500 },
  { id: 3, username: 'LuckyStrike7', wagered: 98650, prize: 200 },
];
const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);

export function Current() {
  return (
    <div className="invictus-root min-h-screen w-full bg-background text-foreground">
      {/* header */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/__mockup/images/invictus-logo.png" alt="" className="w-8 h-8 rounded-md object-cover" />
            <span className="font-bold text-xl tracking-tight uppercase">
              INVICT<span className="text-primary">US</span>
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <span className="text-primary">Home</span>
            <span>Leaderboard</span>
            <span>Content</span>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative pt-24 pb-14 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 relative z-10 flex flex-col items-center text-center">
          <h1 className="font-black uppercase tracking-tighter leading-none mb-4" style={{ fontSize: 'clamp(60px, 11vw, 104px)', lineHeight: 0.88 }}>
            <span className="block" style={{ background: 'linear-gradient(180deg, #F5A800 0%, #ffb300 45%, #e08000 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 0 35px rgba(245,168,0,0.80))' }}>
              Play And
            </span>
            <span className="block" style={{ background: 'linear-gradient(180deg, #ffffff 30%, rgba(255,255,255,0.65) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Get Rewarded.
            </span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-lg mb-10 leading-relaxed">
            Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize.
          </p>
          <div className="flex gap-3 mb-4">
            <span className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full font-bold text-lg" style={{ background: 'linear-gradient(135deg, #1E88F0, #1475E1)', color: '#fff' }}>
              Sign Up on Stake
            </span>
            <span className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full border border-white/15 bg-white/5 font-bold text-lg">
              View Leaderboard <ChevronRight className="w-5 h-5" />
            </span>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-14 mt-4">
            $2,000 Monthly Leaderboard — Live Now
          </div>
        </div>
      </section>

      {/* leaderboard preview */}
      <section className="py-20 bg-black/40">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Live Rankings</p>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
              Current <span className="text-primary">Top 3</span>
            </h2>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 max-w-3xl mx-auto mb-8">
            {top3.map((entry, i) => (
              <div key={entry.id} className="flex-1 rounded-2xl overflow-hidden bg-card" style={{ border: `1px solid ${MEDAL_COLORS[i]}40` }}>
                <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, transparent, ${MEDAL_COLORS[i]}, transparent)` }} />
                <div className="p-5 flex flex-col items-center text-center gap-1">
                  <span className="text-xs font-black tracking-widest" style={{ color: MEDAL_COLORS[i] }}>{RANK_LABELS[i]}</span>
                  <Crown className="w-5 h-5 mt-1" style={{ color: MEDAL_COLORS[i] }} />
                  <p className="font-bold text-lg mt-1">{entry.username}</p>
                  <p className="text-muted-foreground text-xs">{fmt(entry.wagered)} wagered</p>
                  <p className="font-black text-xl mt-1" style={{ color: MEDAL_COLORS[i] }}>{fmt(entry.prize)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* bonuses */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Perks</p>
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight">
              Exclusive <span className="text-primary">Bonuses</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { icon: TrendingUp, big: '10%', title: 'Weekly Lossback', desc: 'Get 10% of your weekly losses back, every single week.' },
              { icon: Gift, big: '🎁', title: 'Giveaways', desc: 'Regular cash and prize giveaways exclusive to the community.' },
              { icon: Zap, big: '+', title: '& Much More', desc: 'Extra bonuses, surprise drops, and community events.' },
            ].map((b, i) => (
              <div key={i} className="relative rounded-2xl p-7 flex flex-col gap-4 bg-card" style={{ border: '1px solid rgba(245,168,0,0.22)' }}>
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-primary/10">
                    <b.icon className="w-6 h-6 text-primary" />
                  </div>
                  <span className="text-4xl font-black text-primary">{b.big}</span>
                </div>
                <div>
                  <p className="font-black text-lg uppercase tracking-wide mb-1">{b.title}</p>
                  <p className="text-muted-foreground text-sm leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how to start */}
      <section className="py-20 bg-black/40">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">Get Started</p>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight">
              3 Steps to <span className="text-primary">Free Rewards</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { n: '01', title: 'Visit Stake.com', desc: 'Create a new account — it only takes a minute.' },
              { n: '02', title: 'Enter Your Code', desc: 'Type the code below when signing up.' },
              { n: '03', title: 'Claim Rewards', desc: 'Unlock lossback, giveaways & leaderboard prizes.' },
            ].map((s, i) => (
              <div key={i} className="relative rounded-2xl p-6 flex flex-col gap-3 bg-white/[0.03] border border-white/[0.07]">
                <span className="text-5xl font-black" style={{ color: 'rgba(245,168,0,0.15)' }}>{s.n}</span>
                <div>
                  <p className="font-black text-base uppercase tracking-wide">{s.title}</p>
                  <p className="text-muted-foreground text-xs mt-1 leading-relaxed">{s.desc}</p>
                </div>
                {i === 1 ? (
                  <div className="mt-auto flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/30">
                    <span className="font-black tracking-widest text-primary text-sm">INVICTUS</span>
                    <Copy className="w-3.5 h-3.5 text-primary/60" />
                  </div>
                ) : (
                  <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    Open <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* community cta */}
      <section className="py-24 text-center">
        <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight mb-3">
          Join the <span className="text-primary">Community</span>
        </h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-8 text-sm">
          Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
        </p>
        <span className="inline-flex items-center gap-3 h-14 px-8 rounded-lg bg-[#5865F2] text-white font-bold text-lg">
          Join the Discord
        </span>
      </section>
    </div>
  );
}
