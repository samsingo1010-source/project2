import './_group.css';
import { Copy, ChevronRight, Trophy, Swords, Flame, Crown, ArrowRight, Shield } from 'lucide-react';

const MEDAL_COLORS = ['#F59E0B', '#94A3B8', '#CD7C2F'];
const RANK_LABELS = ['1ST', '2ND', '3RD'];
const top3 = [
  { id: 1, username: 'ShadowWolf88', wagered: 184200, prize: 1000 },
  { id: 2, username: 'CryptoKing_', wagered: 122400, prize: 500 },
  { id: 3, username: 'LuckyStrike7', wagered: 98650, prize: 200 },
];
const podiumOrder = [
  { ...top3[1], rank: 1, rankLabel: '2ND', color: MEDAL_COLORS[1] },
  { ...top3[0], rank: 0, rankLabel: '1ST', color: MEDAL_COLORS[0] },
  { ...top3[2], rank: 2, rankLabel: '3RD', color: MEDAL_COLORS[2] },
];

const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);

export function RomanGladiator() {
  return (
    <div className="invictus-root min-h-screen w-full text-foreground relative selection:bg-primary/30 selection:text-primary">
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;800;900&family=Cinzel+Decorative:wght@400;700;900&family=Inter:wght@400;500;600;700&display=swap');
        
        .invictus-root {
          font-family: 'Inter', sans-serif;
          background-color: #050505;
          background-image: 
            radial-gradient(circle at 50% 0%, rgba(245, 168, 0, 0.08) 0%, transparent 50%),
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 100% 100%, 40px 40px, 40px 40px;
        }

        .font-cinzel {
          font-family: 'Cinzel', serif;
        }
        
        .font-cinzel-dec {
          font-family: 'Cinzel Decorative', serif;
        }

        .gold-text {
          background: linear-gradient(to bottom, #FFE9A8 0%, #F5C542 45%, #D4AF37 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          filter: drop-shadow(0px 2px 4px rgba(0,0,0,0.8));
        }

        .chiseled-text {
          text-shadow: 
            -1px -1px 1px rgba(255, 255, 255, 0.2), 
            1px 1px 1px rgba(0, 0, 0, 0.8),
            0px 4px 20px rgba(245, 168, 0, 0.4);
        }

        .marble-bg {
          background: #0a0a0a;
          position: relative;
        }
        
        .marble-bg::before {
          content: "";
          position: absolute;
          inset: 0;
          opacity: 0.15;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
          mix-blend-mode: overlay;
          pointer-events: none;
        }

        .roman-border {
          position: relative;
          border: 1px solid rgba(212, 175, 55, 0.2);
          background: linear-gradient(145deg, rgba(20,20,20,0.9) 0%, rgba(5,5,5,0.95) 100%);
          box-shadow: inset 0 0 20px rgba(0,0,0,0.8), 0 10px 30px rgba(0,0,0,0.5);
        }

        .roman-border::before, .roman-border::after {
          content: '';
          position: absolute;
          width: 8px;
          height: 8px;
          border: 1px solid rgba(212, 175, 55, 0.5);
        }
        
        .roman-border::before { top: 4px; left: 4px; border-right: none; border-bottom: none; }
        .roman-border::after { bottom: 4px; right: 4px; border-left: none; border-top: none; }
      `}} />

      {/* header */}
      <header className="fixed top-0 z-50 w-full border-b border-[#D4AF37]/20 bg-black/80 backdrop-blur-xl">
        <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/40 to-transparent"></div>
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm border border-[#D4AF37]/40 p-0.5 bg-black">
              <img src="/__mockup/images/invictus-logo.png" alt="Invictus" className="w-full h-full object-cover" />
            </div>
            <span className="font-cinzel-dec font-bold text-2xl tracking-[0.2em] uppercase text-white drop-shadow-[0_0_10px_rgba(212,175,55,0.3)]">
              INVICT<span className="text-[#D4AF37]">US</span>
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-cinzel font-semibold tracking-widest text-white/60">
            <span className="text-[#D4AF37] relative after:content-[''] after:absolute after:-bottom-2 after:left-0 after:w-full after:h-[1px] after:bg-[#D4AF37]">HOME</span>
            <span className="hover:text-white transition-colors cursor-pointer">LEADERBOARD</span>
            <span className="hover:text-white transition-colors cursor-pointer">CONTENT</span>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative pt-40 pb-24 overflow-hidden flex flex-col items-center justify-center min-h-[90vh]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.15)_0%,rgba(0,0,0,1)_70%)]"></div>
        
        <div className="max-w-6xl mx-auto px-6 relative z-10 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-3 px-6 py-2 border border-[#D4AF37]/30 bg-black/50 backdrop-blur-sm mb-12 uppercase font-cinzel tracking-widest text-sm text-[#D4AF37]">
            <Swords className="w-4 h-4" />
            <span>$2,000 Monthly Leaderboard — Live Now</span>
            <Swords className="w-4 h-4" />
          </div>

          <h1 className="font-cinzel-dec font-black uppercase leading-[0.9] mb-8 chiseled-text" style={{ fontSize: 'clamp(50px, 10vw, 120px)' }}>
            <span className="block text-white mb-2">Play And</span>
            <span className="block gold-text tracking-tight">Get Rewarded.</span>
          </h1>
          
          <p className="font-inter text-white/60 text-lg md:text-xl max-w-2xl mb-12 leading-relaxed font-light">
            Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize. Only the strong survive.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-5 mb-8 w-full sm:w-auto">
            <span className="group relative inline-flex items-center justify-center gap-2 h-16 px-10 bg-gradient-to-r from-[#8B0000] to-[#5C0000] text-white font-cinzel font-bold text-lg tracking-wider uppercase border border-[#D4AF37]/50 shadow-[0_0_30px_rgba(139,0,0,0.5)] cursor-pointer hover:shadow-[0_0_40px_rgba(212,175,55,0.4)] hover:border-[#D4AF37] transition-all duration-300">
              <span className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 mix-blend-overlay pointer-events-none"></span>
              Sign Up on Stake
            </span>
            <span className="group inline-flex items-center justify-center gap-2 h-16 px-10 border border-[#D4AF37]/30 bg-black/50 font-cinzel font-bold text-lg tracking-wider uppercase text-white hover:bg-[#D4AF37]/10 transition-colors cursor-pointer">
              View Leaderboard <ChevronRight className="w-5 h-5 text-[#D4AF37] group-hover:translate-x-1 transition-transform" />
            </span>
          </div>
        </div>
      </section>

      {/* leaderboard preview */}
      <section className="py-24 marble-bg border-y border-[#D4AF37]/10 relative">
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="flex items-center justify-center gap-4 mb-4 opacity-70">
              <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#D4AF37]"></div>
              <p className="font-cinzel text-sm font-bold uppercase tracking-[0.3em] text-[#D4AF37]">Live Rankings</p>
              <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#D4AF37]"></div>
            </div>
            <h2 className="text-4xl md:text-5xl font-cinzel-dec font-black uppercase tracking-widest text-white">
              Current <span className="gold-text">Top 3</span>
            </h2>
          </div>

          {/* Podium layout */}
          <div className="flex flex-col md:flex-row items-end justify-center gap-4 md:gap-6 max-w-4xl mx-auto h-auto md:h-[400px] mt-10">
            {podiumOrder.map((entry) => (
              <div 
                key={entry.id} 
                className={`relative flex-1 w-full roman-border flex flex-col items-center p-6 transition-transform duration-500 hover:-translate-y-2
                  ${entry.rank === 0 ? 'md:h-[350px] z-20' : 'md:h-[280px] z-10'}
                  ${entry.rank === 1 ? 'md:-mr-2' : ''}
                  ${entry.rank === 2 ? 'md:-ml-2' : ''}
                `}
              >
                {entry.rank === 0 && (
                  <Crown className="absolute -top-12 w-16 h-16 animate-pulse" style={{ color: entry.color, filter: `drop-shadow(0 0 20px \${entry.color})` }} />
                )}
                
                <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                  <Shield className="w-32 h-32" />
                </div>
                
                <div className="w-full flex justify-center mb-6">
                  <div className="w-16 h-16 rounded-full border-2 bg-black flex items-center justify-center shadow-[0_0_15px_rgba(0,0,0,0.8)] relative z-10" style={{ borderColor: entry.color }}>
                    <span className="font-cinzel font-black text-xl" style={{ color: entry.color }}>{entry.rankLabel}</span>
                  </div>
                </div>

                <div className="text-center relative z-10 flex-grow flex flex-col justify-center">
                  <p className="font-cinzel font-bold text-xl mb-2 text-white truncate w-full px-2">{entry.username}</p>
                  <div className="inline-block border-t border-b border-white/10 py-2 my-2">
                    <p className="font-inter text-white/50 text-xs uppercase tracking-widest mb-1">Wagered</p>
                    <p className="font-inter text-white font-medium">{fmt(entry.wagered)}</p>
                  </div>
                  <div className="mt-auto pt-4">
                    <p className="font-cinzel font-black text-2xl drop-shadow-md" style={{ color: entry.color }}>{fmt(entry.prize)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* bonuses */}
      <section className="py-24 relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="flex items-center justify-center gap-4 mb-4 opacity-70">
              <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#D4AF37]"></div>
              <p className="font-cinzel text-sm font-bold uppercase tracking-[0.3em] text-[#D4AF37]">Imperial Perks</p>
              <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#D4AF37]"></div>
            </div>
            <h2 className="text-4xl md:text-5xl font-cinzel-dec font-black uppercase tracking-widest text-white">
              Exclusive <span className="gold-text">Bonuses</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Shield, big: '10%', title: 'Weekly Lossback', desc: 'Get 10% of your weekly losses back, every single week. A shield for the wounded.' },
              { icon: Trophy, big: '🎁', title: 'Giveaways', desc: 'Regular cash and prize giveaways exclusive to the community. Spoils of war.' },
              { icon: Flame, big: '+', title: '& Much More', desc: 'Extra bonuses, surprise drops, and community events to keep the fire burning.' },
            ].map((b, i) => (
              <div key={i} className="roman-border p-8 group hover:bg-[#D4AF37]/5 transition-colors duration-500">
                <div className="flex items-start justify-between mb-8">
                  <div className="w-14 h-14 border border-[#D4AF37]/30 bg-black flex items-center justify-center rotate-45 group-hover:rotate-0 transition-transform duration-500">
                    <b.icon className="w-6 h-6 text-[#D4AF37] -rotate-45 group-hover:rotate-0 transition-transform duration-500" />
                  </div>
                  <span className="font-cinzel font-black text-4xl text-[#D4AF37]/30 group-hover:text-[#D4AF37] transition-colors duration-500">{b.big}</span>
                </div>
                <div>
                  <p className="font-cinzel font-bold text-xl uppercase tracking-widest mb-3 text-white">{b.title}</p>
                  <p className="font-inter text-white/50 text-sm leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how to start */}
      <section className="py-24 marble-bg border-t border-[#D4AF37]/10">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-cinzel-dec font-black uppercase tracking-widest text-white mb-4">
              3 Steps to <span className="gold-text">Glory</span>
            </h2>
            <p className="font-inter text-white/50 max-w-xl mx-auto">Enter the arena and claim what is rightfully yours.</p>
          </div>

          <div className="flex flex-col md:flex-row gap-6 relative">
            {/* Horizontal connecting line for desktop */}
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/30 to-transparent -translate-y-1/2"></div>
            
            {[
              { n: 'I', title: 'Visit Stake.com', desc: 'Create a new account — it only takes a minute to enlist.' },
              { n: 'II', title: 'Enter Your Code', desc: 'Type the code below when signing up to show your allegiance.' },
              { n: 'III', title: 'Claim Rewards', desc: 'Unlock lossback, giveaways & climb the leaderboard.' },
            ].map((s, i) => (
              <div key={i} className="flex-1 bg-black border border-[#D4AF37]/20 p-8 relative z-10 flex flex-col items-center text-center group hover:border-[#D4AF37]/50 transition-colors">
                <div className="w-16 h-16 bg-[#0a0a0a] border border-[#D4AF37]/40 flex items-center justify-center mb-6 shadow-[0_0_20px_rgba(0,0,0,1)]">
                  <span className="font-cinzel font-black text-2xl text-[#D4AF37]">{s.n}</span>
                </div>
                
                <h3 className="font-cinzel font-bold text-lg uppercase tracking-wider text-white mb-3">{s.title}</h3>
                <p className="font-inter text-white/50 text-sm leading-relaxed mb-6 flex-grow">{s.desc}</p>
                
                {i === 1 ? (
                  <div className="w-full flex items-center justify-between gap-3 px-5 py-3 border border-[#D4AF37] bg-[#D4AF37]/10 cursor-pointer hover:bg-[#D4AF37]/20 transition-colors">
                    <span className="font-cinzel font-black tracking-[0.2em] text-[#D4AF37] text-sm">INVICTUS</span>
                    <Copy className="w-4 h-4 text-[#D4AF37]" />
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs font-cinzel font-bold tracking-widest text-[#D4AF37] mt-auto uppercase">
                    Proceed <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* community cta */}
      <section className="relative py-32 text-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(139,0,0,0.15)_0%,rgba(0,0,0,1)_70%)]"></div>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/50 to-transparent"></div>
        
        <div className="max-w-2xl mx-auto px-6 relative z-10">
          <Shield className="w-12 h-12 text-[#D4AF37]/50 mx-auto mb-6" />
          <h2 className="text-4xl md:text-5xl font-cinzel-dec font-black uppercase tracking-widest text-white mb-6">
            Join the <span className="gold-text">Legion</span>
          </h2>
          <p className="font-inter text-white/60 mb-10 text-lg">
            Claim your bonuses, gather with your peers, and stay updated on new campaigns — all in the Discord.
          </p>
          <span className="inline-flex items-center justify-center gap-3 h-16 px-12 bg-black border-2 border-[#5865F2] text-[#5865F2] font-cinzel font-bold text-lg tracking-widest uppercase hover:bg-[#5865F2] hover:text-white transition-all duration-300 shadow-[0_0_20px_rgba(88,101,242,0.2)] hover:shadow-[0_0_30px_rgba(88,101,242,0.6)] cursor-pointer">
            Join the Discord
          </span>
        </div>
      </section>
    </div>
  );
}
