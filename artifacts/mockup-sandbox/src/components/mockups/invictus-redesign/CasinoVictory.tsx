import './_group.css';
import React from 'react';
import { Copy, ChevronRight, Trophy, Gift, Crown, ArrowRight, TrendingUp, Zap, Swords } from 'lucide-react';

const MEDAL_COLORS = ['#F5A800', '#E2E8F0', '#CD7F32']; // Gold, Silver, Bronze
const RANK_LABELS = ['I', 'II', 'III']; // Roman numerals
const top3 = [
  { id: 1, username: 'ShadowWolf88', wagered: 184200, prize: 1000 },
  { id: 2, username: 'CryptoKing_', wagered: 122400, prize: 500 },
  { id: 3, username: 'LuckyStrike7', wagered: 98650, prize: 200 },
];

const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);

const customStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Cinzel:ital,wght@0,400;0,600;0,700;0,900;1,400;1,700;1,900&family=Outfit:wght@300;400;500;600;800;900&display=swap');
  
  .font-cinzel { font-family: 'Cinzel', serif; }
  .font-outfit { font-family: 'Outfit', sans-serif; }
  
  .bg-engraved {
    background-color: #050505;
    background-image: 
      radial-gradient(circle at 50% 0%, rgba(245,168,0,0.08) 0%, transparent 60%),
      repeating-linear-gradient(45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 8px),
      repeating-linear-gradient(-45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 8px);
  }

  .bg-medallion {
    background-image: 
      radial-gradient(circle at center, rgba(245,168,0,0.1) 0%, transparent 60%),
      repeating-radial-gradient(circle at center, transparent 0, transparent 4px, rgba(255,255,255,0.02) 4px, rgba(255,255,255,0.02) 5px);
  }
  
  .gold-gradient-text {
    background: linear-gradient(180deg, #F5A800 0%, #ffdf80 45%, #b37a00 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 2px 15px rgba(245,168,0,0.25));
  }
  
  .glass-card {
    background: linear-gradient(180deg, rgba(20,20,20,0.8) 0%, rgba(5,5,5,0.95) 100%);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 8px 30px rgba(0,0,0,0.5);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255,255,255,0.05);
  }

  .glass-card:hover {
    border-color: rgba(245,168,0,0.3);
    box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 8px 40px rgba(245,168,0,0.1);
  }
`;

const LaurelWreath = ({ color, className }: { color: string, className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} fill="none" stroke={color} strokeWidth="2.5">
    {/* Left branch */}
    <path d="M 100,190 C 40,190 15,130 15,80 C 15,40 35,20 80,15" strokeLinecap="round" />
    {/* Right branch */}
    <path d="M 100,190 C 160,190 185,130 185,80 C 185,40 165,20 120,15" strokeLinecap="round" />
    
    {/* Left leaves */}
    <path d="M 18,140 C 40,130 50,140 45,155 C 35,160 18,150 18,140 Z" fill={color} stroke="none" />
    <path d="M 15,100 C 40,90 50,100 45,115 C 35,120 15,110 15,100 Z" fill={color} stroke="none" />
    <path d="M 18,60 C 45,50 55,60 50,75 C 40,80 18,70 18,60 Z" fill={color} stroke="none" />
    <path d="M 30,25 C 60,15 70,25 60,40 C 50,45 30,35 30,25 Z" fill={color} stroke="none" />

    {/* Right leaves */}
    <path d="M 182,140 C 160,130 150,140 155,155 C 165,160 182,150 182,140 Z" fill={color} stroke="none" />
    <path d="M 185,100 C 160,90 150,100 155,115 C 165,120 185,110 185,100 Z" fill={color} stroke="none" />
    <path d="M 182,60 C 155,50 145,60 150,75 C 160,80 182,70 182,60 Z" fill={color} stroke="none" />
    <path d="M 170,25 C 140,15 130,25 140,40 C 150,45 170,35 170,25 Z" fill={color} stroke="none" />
  </svg>
);

function LeaderboardCard({ entry, rank, color, height, isFirst = false }: { entry: any, rank: number, color: string, height: string, isFirst?: boolean }) {
  return (
    <div className={`flex-1 glass-card rounded-2xl overflow-hidden relative flex flex-col items-center p-6 \${height} transition-transform duration-500 hover:-translate-y-2`} style={{ borderTop: `2px solid \${color}` }}>
      <div className="absolute inset-0 bg-medallion opacity-30 mix-blend-overlay"></div>
      
      {isFirst && (
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-48 h-48 bg-primary/20 blur-3xl rounded-full"></div>
      )}
      
      <div className="relative z-10 flex flex-col items-center w-full h-full justify-between">
        <div className="relative flex items-center justify-center w-20 h-20 mb-2">
          <LaurelWreath color={color} className="absolute inset-0 w-full h-full drop-shadow-md" />
          <span className="font-cinzel text-xl font-black drop-shadow-md" style={{ color }}>{RANK_LABELS[rank]}</span>
        </div>
        
        <div className="text-center w-full mt-2">
          <p className="font-outfit font-bold text-xl text-white truncate px-2">{entry.username}</p>
          <div className="w-full h-[1px] bg-white/10 my-3 relative">
            <div className="absolute left-1/2 -translate-x-1/2 -top-[3px] w-1.5 h-1.5 rotate-45" style={{ background: color }}></div>
          </div>
          <p className="text-white/40 font-outfit text-xs uppercase tracking-[0.15em] mb-1">Total Wagered</p>
          <p className="font-outfit font-medium text-sm text-white/80 mb-4">{fmt(entry.wagered)}</p>
        </div>
        
        <div className="mt-auto bg-black/60 w-full py-3 rounded-lg border border-white/5 flex flex-col items-center justify-center backdrop-blur-sm">
          <span className="text-[10px] uppercase tracking-widest text-white/50 mb-1 font-cinzel">Prize</span>
          <p className="font-cinzel font-black text-2xl" style={{ color, textShadow: `0 0 15px \${color}40` }}>{fmt(entry.prize)}</p>
        </div>
      </div>
    </div>
  );
}

export default function CasinoVictory() {
  return (
    <div className="invictus-root min-h-screen w-full bg-[#050505] text-white font-outfit overflow-x-hidden selection:bg-primary/30">
      <style>{customStyles}</style>

      {/* header */}
      <header className="fixed top-0 z-50 w-full border-b border-white/5 bg-[#050505]/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer">
            <div className="w-10 h-10 rounded border border-primary/30 flex items-center justify-center bg-black overflow-hidden relative shadow-[0_0_15px_rgba(245,168,0,0.15)]">
              <img src="/__mockup/images/invictus-logo.png" alt="Invictus" className="w-full h-full object-cover" />
            </div>
            <span className="font-cinzel font-black text-2xl tracking-[0.15em] text-white">
              INVICT<span className="text-primary">US</span>
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8 font-outfit text-sm font-semibold tracking-wider uppercase text-white/60">
            <span className="text-primary cursor-pointer hover:text-primary transition-colors">Home</span>
            <span className="cursor-pointer hover:text-white transition-colors">Leaderboard</span>
            <span className="cursor-pointer hover:text-white transition-colors">Content</span>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative pt-36 pb-24 overflow-hidden flex flex-col items-center justify-center min-h-[90vh]">
        <div className="absolute inset-0 z-0 opacity-[0.03] flex items-center justify-center pointer-events-none mt-10">
          <LaurelWreath color="#F5A800" className="w-[120vw] h-[120vw] max-w-[1200px] max-h-[1200px]" />
        </div>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/10 blur-[100px] rounded-full pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto px-6 relative z-10 flex flex-col items-center text-center">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-[1px] w-8 md:w-16 bg-gradient-to-r from-transparent to-primary/60"></div>
            <span className="font-cinzel text-xs md:text-sm font-bold uppercase tracking-[0.3em] text-primary">
              Fortune Favors The Unconquered
            </span>
            <div className="h-[1px] w-8 md:w-16 bg-gradient-to-l from-transparent to-primary/60"></div>
          </div>
          
          <h1 className="font-outfit font-black uppercase tracking-tighter leading-[0.85] mb-8" style={{ fontSize: 'clamp(60px, 11vw, 110px)' }}>
            <span className="block text-white mb-2">Play And</span>
            <span className="block font-cinzel italic font-black gold-gradient-text pr-2 pb-2">Get Rewarded.</span>
          </h1>
          
          <p className="text-white/60 font-outfit text-lg max-w-lg mb-12 leading-relaxed font-light">
            Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-16 w-full sm:w-auto">
            <span className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full font-bold text-lg cursor-pointer transition-all hover:scale-105" 
                  style={{ background: 'linear-gradient(135deg, #1E88F0, #1475E1)', color: '#fff', boxShadow: '0 0 25px rgba(30,136,240,0.3)' }}>
              Sign Up on Stake
            </span>
            <span className="inline-flex items-center justify-center gap-2 h-14 px-8 rounded-full border border-white/20 bg-white/5 font-bold text-lg cursor-pointer transition-all hover:bg-white/10 hover:border-white/30 backdrop-blur-md">
              View Leaderboard <ChevronRight className="w-5 h-5" />
            </span>
          </div>
          
          <div className="relative group cursor-pointer inline-block">
            <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full group-hover:bg-primary/30 transition-all duration-500"></div>
            <div className="relative inline-flex items-center gap-3 px-6 py-3 rounded-full bg-[#0A0A0A]/80 border border-primary/30 backdrop-blur-md">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_10px_rgba(245,168,0,1)]"></div>
              <span className="font-cinzel font-bold text-primary text-sm tracking-wider uppercase">
                $2,000 Monthly Leaderboard — Live Now
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* leaderboard preview */}
      <section className="py-24 relative border-t border-white/5 bg-[#080808]">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>
        <div className="absolute bottom-0 w-full h-[300px] bg-gradient-to-t from-primary/5 to-transparent pointer-events-none"></div>
        
        <div className="max-w-6xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Crown className="w-4 h-4 text-primary" />
              <p className="font-cinzel text-sm font-bold uppercase tracking-[0.2em] text-primary">The Victory Streak</p>
              <Crown className="w-4 h-4 text-primary" />
            </div>
            <h2 className="font-outfit text-4xl md:text-5xl font-black uppercase tracking-tight">
              Current <span className="font-cinzel italic gold-gradient-text">Top 3</span>
            </h2>
          </div>
          
          <div className="flex flex-col md:flex-row gap-6 max-w-4xl mx-auto relative items-end">
            <LeaderboardCard entry={top3[1]} rank={1} color={MEDAL_COLORS[1]} height="md:h-[300px] h-auto min-h-[300px]" />
            <LeaderboardCard entry={top3[0]} rank={0} color={MEDAL_COLORS[0]} height="md:h-[340px] h-auto min-h-[300px]" isFirst />
            <LeaderboardCard entry={top3[2]} rank={2} color={MEDAL_COLORS[2]} height="md:h-[280px] h-auto min-h-[300px]" />
          </div>
        </div>
      </section>

      {/* bonuses */}
      <section className="py-24 relative overflow-hidden bg-engraved">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#050505]/80 to-transparent"></div>
        
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <div className="text-center mb-20">
            <p className="font-cinzel text-sm font-bold uppercase tracking-[0.2em] text-primary mb-4">Spoils of War</p>
            <h2 className="font-outfit text-4xl md:text-5xl font-black uppercase tracking-tight">
              Exclusive <span className="font-cinzel italic gold-gradient-text">Bonuses</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: TrendingUp, big: '10%', title: 'Weekly Lossback', desc: 'Get 10% of your weekly losses back, every single week. A shield for your bankroll.' },
              { icon: Gift, big: '🎁', title: 'Giveaways', desc: 'Regular cash and prize giveaways exclusive to the unconquered community.' },
              { icon: Zap, big: '+', title: '& Much More', desc: 'Extra bonuses, surprise drops, and high-stakes community events.' },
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
                  <div className="w-8 h-[2px] bg-primary/40 mb-5 group-hover:w-16 transition-all duration-300"></div>
                  <p className="font-outfit font-black text-xl uppercase tracking-wide mb-3 text-white">{b.title}</p>
                  <p className="text-white/60 font-outfit text-sm leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how to start */}
      <section className="py-24 bg-[#080808] relative border-y border-white/5 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.02] pointer-events-none">
          <Swords className="w-[80vw] h-[80vw] text-white" strokeWidth={1} />
        </div>
        
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <div className="text-center mb-20">
            <p className="font-cinzel text-sm font-bold uppercase tracking-[0.2em] text-primary mb-4">Path to Glory</p>
            <h2 className="font-outfit text-4xl md:text-5xl font-black uppercase tracking-tight">
              3 Steps to <span className="font-cinzel italic gold-gradient-text">Rewards</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 mt-8">
            {[
              { n: 'I', title: 'Visit Stake.com', desc: 'Create a new account — it only takes a minute to join the ranks.' },
              { n: 'II', title: 'Enter Your Code', desc: 'Type the code below when signing up to claim your allegiance.' },
              { n: 'III', title: 'Claim Rewards', desc: 'Unlock lossback, giveaways & conquer the leaderboard.' },
            ].map((s, i) => (
              <div key={i} className="relative rounded-2xl p-8 flex flex-col items-center text-center bg-white/[0.02] border border-white/10 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1 hover:bg-white/[0.03]">
                <div className="absolute -top-7 px-4 bg-[#080808]">
                   <div className="w-14 h-14 rounded-full border border-primary/40 flex items-center justify-center bg-[#0A0A0A] text-primary font-cinzel font-black text-xl shadow-[0_0_15px_rgba(245,168,0,0.2)]">
                      {s.n}
                   </div>
                </div>
                
                <div className="mt-8 w-full flex-1 flex flex-col">
                  <p className="font-outfit font-black text-lg uppercase tracking-wide text-white mb-3">{s.title}</p>
                  <p className="text-white/60 font-outfit text-sm leading-relaxed mb-8 flex-1">{s.desc}</p>
                  
                  {i === 1 ? (
                    <div className="w-full mt-auto flex items-center justify-between gap-3 px-5 py-3.5 rounded-xl bg-primary/10 border border-primary/30 cursor-pointer hover:bg-primary/20 hover:border-primary/50 transition-all">
                      <span className="font-cinzel font-black tracking-[0.15em] text-primary text-base">INVICTUS</span>
                      <Copy className="w-4 h-4 text-primary" />
                    </div>
                  ) : (
                    <span className="w-full mt-auto inline-flex items-center justify-center gap-2 py-3 text-sm font-bold font-outfit text-white/40 group hover:text-primary transition-colors cursor-pointer">
                      Open <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* community cta */}
      <section className="py-32 relative overflow-hidden flex flex-col items-center justify-center text-center">
        <div className="absolute inset-0 bg-medallion opacity-10 mix-blend-overlay"></div>
        <div className="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-primary/10 to-transparent pointer-events-none"></div>
        
        <div className="relative z-10 max-w-2xl mx-auto px-6">
          <Trophy className="w-16 h-16 text-primary mx-auto mb-8 opacity-90 drop-shadow-[0_0_15px_rgba(245,168,0,0.5)]" />
          <h2 className="font-outfit text-4xl md:text-5xl lg:text-6xl font-black uppercase tracking-tight mb-6">
            Join the <span className="font-cinzel italic gold-gradient-text">Conquest</span>
          </h2>
          <p className="text-white/60 font-outfit text-lg max-w-md mx-auto mb-10 leading-relaxed">
            Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
          </p>
          <span className="inline-flex items-center justify-center gap-3 h-14 px-10 rounded-lg bg-[#5865F2] text-white font-bold text-lg font-outfit cursor-pointer transition-all hover:bg-[#4752C4] hover:shadow-[0_0_25px_rgba(88,101,242,0.4)] hover:-translate-y-1">
            Join the Discord
          </span>
        </div>
      </section>
    </div>
  );
}
