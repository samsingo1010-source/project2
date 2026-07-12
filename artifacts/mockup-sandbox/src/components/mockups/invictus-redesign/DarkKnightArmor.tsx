import './_group.css';
import { Copy, ChevronRight, Shield, Crosshair, ArrowRight, Zap, Hexagon, Swords } from 'lucide-react';

const MEDAL_COLORS = ['#D4AF37', '#A1A1AA', '#B45309']; // Cold Gold, Steel, Dark Copper
const RANK_LABELS = ['1ST', '2ND', '3RD'];
const top3 = [
  { id: 1, username: 'ShadowWolf88', wagered: 184200, prize: 1000 },
  { id: 2, username: 'CryptoKing_', wagered: 122400, prize: 500 },
  { id: 3, username: 'LuckyStrike7', wagered: 98650, prize: 200 },
];
const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);

export function DarkKnightArmor() {
  return (
    <div className="invictus-root min-h-screen w-full bg-[#09090b] text-zinc-100 font-sans selection:bg-[#D4AF37]/30">
      <style dangerouslySetInnerHTML={{__html: `
        .clip-chamfer {
          clip-path: polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px);
        }
        .clip-chamfer-btn {
          clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
        }
        .armor-bg {
          background-image: repeating-linear-gradient(
            45deg,
            #18181b 0,
            #18181b 1px,
            transparent 1px,
            transparent 8px
          );
        }
      `}} />
      
      {/* header */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-800 bg-[#09090b]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-900 border border-zinc-700 flex items-center justify-center clip-chamfer-btn">
              <Shield className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <span className="font-black text-xl tracking-widest uppercase text-zinc-100">
              INVICT<span className="text-[#D4AF37]">US</span>
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold tracking-widest uppercase text-zinc-500">
            <span className="text-[#D4AF37] border-b-2 border-[#D4AF37] pb-1">Home</span>
            <span className="hover:text-zinc-300 transition-colors cursor-pointer">Leaderboard</span>
            <span className="hover:text-zinc-300 transition-colors cursor-pointer">Armory</span>
          </nav>
        </div>
      </header>

      {/* hero */}
      <section className="relative pt-24 pb-20 overflow-hidden">
        {/* Background diagonal slashes */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
          <div className="absolute top-20 left-[-10%] w-[120%] h-[1px] bg-zinc-600 -rotate-12" />
          <div className="absolute top-40 left-[-10%] w-[120%] h-[1px] bg-zinc-700 -rotate-12" />
        </div>
        
        <div className="max-w-6xl mx-auto px-6 relative z-10 flex flex-col items-center text-center">
          <h1 className="font-black uppercase tracking-tighter leading-none mb-6 flex flex-col gap-1" style={{ fontSize: 'clamp(56px, 10vw, 104px)' }}>
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-zinc-200 to-zinc-500">
              Play And
            </span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-b from-[#FCD34D] via-[#D4AF37] to-[#92751A] drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)]">
              Get Rewarded.
            </span>
          </h1>
          <p className="text-zinc-400 text-sm md:text-base max-w-lg mb-10 leading-relaxed uppercase tracking-wider font-semibold">
            Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <button className="clip-chamfer-btn h-14 px-10 flex items-center justify-center gap-2 font-black text-sm uppercase tracking-widest transition-transform hover:scale-105 active:scale-95 bg-gradient-to-br from-[#1E88F0] to-[#0B4477] text-white border-b-2 border-[#093259]">
              Sign Up on Stake
            </button>
            <button className="clip-chamfer-btn h-14 px-10 flex items-center justify-center gap-2 bg-zinc-900 text-zinc-300 font-black text-sm uppercase tracking-widest transition-all hover:bg-zinc-800 hover:text-white border border-zinc-700 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05)]">
              View Leaderboard <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          
          <div className="inline-flex items-center gap-3 px-5 py-2.5 clip-chamfer-btn bg-zinc-900/80 border-l-2 border-[#D4AF37] text-zinc-400 text-xs font-black uppercase tracking-widest shadow-[inset_10px_0_20px_-10px_rgba(212,175,55,0.1)] backdrop-blur-sm">
            <span className="w-2 h-2 bg-[#D4AF37] animate-[pulse_2s_ease-in-out_infinite]"></span>
            $2,000 Monthly Leaderboard — Live Now
          </div>
        </div>
      </section>

      {/* leaderboard preview */}
      <section className="py-24 bg-zinc-950 border-y border-zinc-900 relative">
        <div className="absolute inset-0 armor-bg opacity-30" />
        <div className="max-w-5xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-4 mb-4">
              <div className="w-12 h-[1px] bg-zinc-700" />
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">Live Rankings</p>
              <div className="w-12 h-[1px] bg-zinc-700" />
            </div>
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-zinc-100">
              Current <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] to-[#92751A]">Top 3</span>
            </h2>
          </div>
          
          <div className="flex flex-col md:flex-row gap-6 max-w-4xl mx-auto">
            {top3.map((entry, i) => (
              <div key={entry.id} className="flex-1 p-[1px] clip-chamfer transition-transform hover:-translate-y-2 duration-300" style={{ background: `linear-gradient(135deg, ${MEDAL_COLORS[i]}, #27272a 60%)` }}>
                <div className="h-full w-full bg-[#09090b] p-8 clip-chamfer flex flex-col items-center text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-[3px]" style={{ backgroundColor: MEDAL_COLORS[i] }} />
                  
                  <Shield className="w-10 h-10 mb-4 opacity-90" style={{ color: MEDAL_COLORS[i] }} />
                  <span className="text-xs font-black tracking-[0.2em] mb-4" style={{ color: MEDAL_COLORS[i] }}>RANK {RANK_LABELS[i]}</span>
                  
                  <p className="font-black text-xl uppercase tracking-wider text-zinc-100 mb-2">{entry.username}</p>
                  
                  <div className="w-12 h-[2px] bg-zinc-800 my-4" />
                  
                  <p className="text-zinc-600 text-[10px] font-black uppercase tracking-widest mb-1">Wagered</p>
                  <p className="text-zinc-300 font-mono text-sm font-bold tracking-wider mb-6">{fmt(entry.wagered)}</p>
                  
                  <div className="mt-auto w-full pt-5 border-t border-zinc-800/50 bg-zinc-900/40 -mx-8 -mb-8 px-8 pb-8">
                    <p className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-1">Bounty</p>
                    <p className="font-black text-3xl" style={{ color: MEDAL_COLORS[i] }}>{fmt(entry.prize)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* bonuses */}
      <section className="py-24">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-4 mb-4">
              <div className="w-12 h-[1px] bg-zinc-700" />
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">Armory Perks</p>
              <div className="w-12 h-[1px] bg-zinc-700" />
            </div>
            <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-zinc-100">
              Exclusive <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] to-[#92751A]">Bonuses</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Crosshair, big: '10%', title: 'Weekly Lossback', desc: 'Get 10% of your weekly losses back, every single week.' },
              { icon: Swords, big: 'LOOT', title: 'Giveaways', desc: 'Regular cash and prize giveaways exclusive to the community.' },
              { icon: Zap, big: 'BUFF', title: '& Much More', desc: 'Extra bonuses, surprise drops, and community events.' },
            ].map((b, i) => (
              <div key={i} className="relative p-[1px] clip-chamfer bg-gradient-to-b from-zinc-700 to-zinc-900 group">
                <div className="h-full bg-zinc-950 p-8 clip-chamfer flex flex-col">
                  <div className="flex items-start justify-between mb-8">
                    <div className="w-12 h-12 bg-zinc-900 border border-zinc-700 clip-chamfer-btn flex items-center justify-center group-hover:border-[#D4AF37]/50 transition-colors">
                      <b.icon className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <span className="text-2xl font-black tracking-widest text-zinc-800">{b.big}</span>
                  </div>
                  <div>
                    <p className="font-black text-lg uppercase tracking-wider text-zinc-100 mb-3">{b.title}</p>
                    <p className="text-zinc-400 text-sm leading-relaxed font-medium">{b.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how to start */}
      <section className="py-24 bg-zinc-950 border-y border-zinc-900 relative">
        <div className="absolute inset-0 armor-bg opacity-30" />
        <div className="max-w-4xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <div className="inline-flex items-center justify-center gap-4 mb-4">
              <div className="w-12 h-[1px] bg-zinc-700" />
              <p className="text-xs font-black uppercase tracking-widest text-zinc-500">Initiation</p>
              <div className="w-12 h-[1px] bg-zinc-700" />
            </div>
            <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-zinc-100">
              3 Steps to <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] to-[#92751A]">Free Rewards</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            <div className="hidden md:block absolute top-12 left-10 right-10 h-[2px] bg-zinc-800 z-0" />
            
            {[
              { n: '01', title: 'Visit Stake.com', desc: 'Create a new account — it only takes a minute.' },
              { n: '02', title: 'Enter Your Code', desc: 'Type the code below when signing up.' },
              { n: '03', title: 'Claim Rewards', desc: 'Unlock lossback, giveaways & leaderboard prizes.' },
            ].map((s, i) => (
              <div key={i} className="relative z-10 flex flex-col bg-zinc-900 border border-zinc-800 p-8 clip-chamfer shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
                <div className="w-14 h-14 bg-zinc-950 border border-zinc-700 clip-chamfer-btn flex items-center justify-center mb-6">
                  <span className="text-xl font-black text-[#D4AF37]">{s.n}</span>
                </div>
                <p className="font-black text-lg uppercase tracking-wide text-zinc-100 mb-3">{s.title}</p>
                <p className="text-zinc-400 text-sm leading-relaxed mb-8 font-medium">{s.desc}</p>
                
                {i === 1 ? (
                  <div className="mt-auto flex items-center justify-between gap-3 px-5 py-3 bg-zinc-950 border border-zinc-700 clip-chamfer-btn cursor-pointer hover:border-[#D4AF37]/50 transition-colors group">
                    <span className="font-black tracking-widest text-zinc-200 text-sm group-hover:text-[#D4AF37] transition-colors">INVICTUS</span>
                    <Copy className="w-4 h-4 text-zinc-500 group-hover:text-[#D4AF37] transition-colors" />
                  </div>
                ) : (
                  <span className="mt-auto inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-600 hover:text-[#D4AF37] transition-colors cursor-pointer">
                    Proceed <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* community cta */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="absolute top-1/2 left-0 w-full h-[1px] bg-zinc-600 transform -translate-y-1/2" />
          <div className="absolute top-0 left-1/2 w-[1px] h-full bg-zinc-600 transform -translate-x-1/2" />
          <div className="absolute top-1/2 left-1/2 w-[600px] h-[600px] border border-zinc-600 rotate-45 transform -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] border border-zinc-700 rotate-45 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
        
        <div className="max-w-2xl mx-auto px-6 text-center relative z-10 bg-zinc-950/80 backdrop-blur-md p-16 clip-chamfer border border-zinc-800 shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
          <Hexagon className="w-12 h-12 text-[#D4AF37] mx-auto mb-6 opacity-80" />
          <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-zinc-100 mb-6">
            Join the <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D4AF37] to-[#92751A]">Community</span>
          </h2>
          <p className="text-zinc-400 text-sm uppercase tracking-wider mb-10 leading-relaxed max-w-md mx-auto font-medium">
            Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
          </p>
          <button className="clip-chamfer-btn h-14 px-12 inline-flex items-center justify-center gap-3 bg-[#5865F2] hover:bg-[#4752C4] text-white font-black text-sm uppercase tracking-widest transition-colors">
            Join the Discord
          </button>
        </div>
      </section>
    </div>
  );
}
