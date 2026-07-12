import React from 'react';
import './_group.css';
import { Copy, ArrowRight } from 'lucide-react';

const MEDAL_COLORS = ['#c59217', '#9ca3af', '#b45309'];
const top3 = [
  { id: 1, username: 'ShadowWolf88', wagered: 184200, prize: 1000 },
  { id: 2, username: 'CryptoKing_', wagered: 122400, prize: 500 },
  { id: 3, username: 'LuckyStrike7', wagered: 98650, prize: 200 },
];
const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);

export function ModernUnconquered() {
  return (
    <div className="invictus-root min-h-[100dvh] w-full text-white gritty-bg relative selection:bg-[#c59217] selection:text-black overflow-x-hidden">
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Manrope:wght@400;600;800&display=swap');
        
        .font-anton { font-family: 'Anton', sans-serif; }
        .font-manrope { font-family: 'Manrope', sans-serif; }
        
        .text-stroke {
          -webkit-text-stroke: 1px rgba(255,255,255,0.15);
          color: transparent;
        }
        
        .gritty-bg {
          background-color: #070707;
          background-image: radial-gradient(circle at 50% -20%, #1a1a1a 0%, #070707 70%);
        }
        
        .gold-glow {
          box-shadow: 0 0 40px rgba(197, 146, 23, 0.15);
        }
      `}} />

      {/* Noise Texture Overlay */}
      <svg className="pointer-events-none fixed inset-0 z-[100] h-full w-full opacity-[0.03] mix-blend-difference" xmlns="http://www.w3.org/2000/svg">
        <filter id="noiseFilter">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noiseFilter)" />
      </svg>

      {/* Header */}
      <header className="absolute top-0 left-0 w-full z-50 p-6 md:p-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/__mockup/images/invictus-logo.png" alt="INVICTUS Logo" className="w-10 h-10 grayscale contrast-[1.5] brightness-125 mix-blend-lighten object-contain" />
            <span className="font-anton text-3xl tracking-wider uppercase text-white mt-1">
              INVICT<span className="text-[#c59217]">US</span>
            </span>
          </div>
          
          <nav className="hidden md:flex items-center gap-10">
            {['Home', 'Leaderboard', 'Content'].map((item, i) => (
              <a key={item} href="#" className={`font-anton text-lg uppercase tracking-widest ${i === 0 ? 'text-[#c59217]' : 'text-white/40 hover:text-white transition-colors'}`}>
                {item}
              </a>
            ))}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-40 pb-20 px-6 md:px-10 flex flex-col justify-center min-h-screen">
        <div className="absolute inset-0 overflow-hidden pointer-events-none flex items-center justify-center">
           <div className="text-[25vw] font-anton opacity-[0.02] leading-none whitespace-nowrap text-stroke select-none">
             UNCONQUERED
           </div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto w-full flex flex-col">
           <div className="inline-flex items-center gap-3 px-4 py-2 bg-white/[0.03] border border-white/10 uppercase tracking-widest text-xs font-bold w-max mb-12">
              <span className="w-2 h-2 bg-[#c59217] rounded-full animate-pulse"></span>
              $2,000 Monthly Leaderboard — Live Now
           </div>
           
           <h1 className="font-anton uppercase text-[15vw] md:text-[12vw] leading-[0.85] tracking-tight mb-8">
             <span className="block text-white">Play And</span>
             <span className="block text-[#c59217] md:pl-[12vw]">Get Rewarded.</span>
           </h1>
           
           <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-10 mt-8 border-t border-white/10 pt-10">
              <p className="font-manrope text-white/50 text-lg md:text-xl max-w-md font-medium leading-relaxed">
                 Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb — and the bigger your prize.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                 <button className="flex items-center justify-center h-16 px-10 bg-[#1E88F0] hover:bg-[#1475E1] text-white font-anton text-xl uppercase tracking-widest transition-colors">
                    Sign Up on Stake
                 </button>
                 <button className="flex items-center justify-center h-16 px-10 border border-white/20 hover:border-white/50 bg-white/5 hover:bg-white/10 text-white font-anton text-xl uppercase tracking-widest transition-colors gap-3 group">
                    View Leaderboard <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                 </button>
              </div>
           </div>
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="relative py-24 px-6 md:px-10 border-t border-white/5 bg-[#030303]">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-16">
          <div className="lg:w-1/3 flex flex-col">
             <h2 className="font-anton text-5xl md:text-7xl uppercase leading-[0.9] mb-8">
               Current <br/><span className="text-white/20 text-stroke">Top 3</span>
             </h2>
             <p className="font-manrope text-white/40 text-lg max-w-sm">
               The live rankings for this month's wager race. Only the most resilient rise to the top.
             </p>
          </div>
          
          <div className="lg:w-2/3 flex flex-col gap-4">
            {top3.map((entry, i) => (
              <div key={entry.id} className="group flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 md:p-8 bg-white/[0.02] border border-white/5 hover:border-white/20 transition-colors relative overflow-hidden">
                 {/* Decorative large number */}
                 <div className="absolute -right-4 -bottom-8 text-8xl font-anton text-white/[0.02] group-hover:text-white/[0.05] transition-colors pointer-events-none select-none">
                   0{i+1}
                 </div>
                 
                 <div className="flex items-center gap-6 relative z-10">
                   <div className="font-anton text-5xl" style={{ color: MEDAL_COLORS[i] }}>0{i+1}</div>
                   <div>
                     <div className="font-manrope font-bold text-2xl mb-1">{entry.username}</div>
                     <div className="font-manrope text-white/40 text-sm uppercase tracking-widest">{fmt(entry.wagered)} Wagered</div>
                   </div>
                 </div>
                 
                 <div className="mt-6 sm:mt-0 relative z-10 text-left sm:text-right">
                   <div className="font-manrope text-white/40 text-xs uppercase tracking-widest mb-1">Prize</div>
                   <div className="font-anton text-4xl" style={{ color: MEDAL_COLORS[i] }}>{fmt(entry.prize)}</div>
                 </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bonuses */}
      <section className="relative py-24 px-6 md:px-10 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
            <h2 className="font-anton text-5xl md:text-7xl uppercase leading-[0.9]">
               Exclusive <br/><span className="text-[#c59217]">Bonuses</span>
            </h2>
            <p className="font-manrope text-white/40 text-lg max-w-sm text-left md:text-right">
              The spoils of war. Premium perks reserved for the INVICTUS community.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { n: '10%', title: 'Weekly Lossback', desc: 'Get 10% of your weekly losses back, every single week.' },
              { n: '🎁', title: 'Giveaways', desc: 'Regular cash and prize giveaways exclusive to the community.' },
              { n: '+', title: '& Much More', desc: 'Extra bonuses, surprise drops, and community events.' },
            ].map((b, i) => (
              <div key={i} className="bg-[#050505] border border-white/5 p-8 md:p-10 flex flex-col h-full group hover:border-[#c59217]/30 hover:bg-white/[0.02] transition-colors relative overflow-hidden">
                <div className="text-6xl font-anton text-white/10 group-hover:text-[#c59217] transition-colors mb-auto pb-16">
                   {b.n}
                </div>
                <div>
                  <h3 className="font-anton text-3xl uppercase tracking-wide mb-3">{b.title}</h3>
                  <p className="font-manrope text-white/40 text-sm leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Steps */}
      <section className="relative py-24 px-6 md:px-10 border-t border-white/5 bg-[#030303]">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-anton text-5xl md:text-7xl uppercase leading-[0.9] text-center mb-24">
            3 Steps to <span className="text-white/20 text-stroke">Free Rewards</span>
          </h2>
          
          <div className="flex flex-col md:flex-row justify-between relative gap-12 md:gap-6">
             {/* Connecting line */}
             <div className="absolute top-8 left-0 w-full h-[1px] bg-white/5 hidden md:block z-0"></div>
             
             {[
               { n: '01', title: 'Visit Stake.com', desc: 'Create a new account — it only takes a minute.' },
               { n: '02', title: 'Enter Your Code', desc: 'Type the code below when signing up.' },
               { n: '03', title: 'Claim Rewards', desc: 'Unlock lossback, giveaways & leaderboard prizes.' },
             ].map((s, i) => (
               <div key={i} className="relative z-10 flex flex-col items-center text-center w-full md:w-1/3 px-4">
                  <div className="w-16 h-16 bg-[#030303] border border-white/10 flex items-center justify-center font-anton text-2xl mb-8 text-[#c59217]">
                     {s.n}
                  </div>
                  <h3 className="font-anton text-2xl uppercase tracking-wide mb-4">{s.title}</h3>
                  <p className="font-manrope text-white/40 text-sm max-w-[240px] mx-auto mb-8">
                     {s.desc}
                  </p>
                  {i === 1 && (
                     <div className="flex items-center gap-4 bg-white/[0.03] border border-white/20 px-6 py-3 cursor-pointer hover:bg-white/[0.06] hover:border-white/40 transition-colors">
                        <span className="font-anton text-xl tracking-widest text-white mt-1">INVICTUS</span>
                        <Copy className="w-4 h-4 text-white/50" />
                     </div>
                  )}
               </div>
             ))}
          </div>
        </div>
      </section>

      {/* Community CTA */}
      <section className="relative py-32 px-6 md:px-10 bg-[#c59217] overflow-hidden">
        {/* Texture overlay for the gold section */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '16px 16px' }}></div>
        <div className="absolute -top-[50%] -left-[10%] text-[30vw] font-anton opacity-10 text-black leading-none whitespace-nowrap pointer-events-none select-none">
          UNCONQUERED
        </div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10 flex flex-col items-center">
          <h2 className="font-anton text-6xl md:text-8xl uppercase leading-[0.9] text-black mb-6">
            Join the <br/>Community
          </h2>
          <p className="font-manrope text-black/80 font-bold text-lg md:text-xl max-w-lg mb-12">
            Claim your bonuses, get support, and stay updated on new competitions — all in the Discord.
          </p>
          
          <button className="h-16 px-12 bg-[#050505] text-white font-anton text-xl uppercase tracking-widest hover:bg-[#1a1a1a] transition-colors flex items-center gap-4 group">
            Join the Discord
            <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
          </button>
        </div>
      </section>
    </div>
  );
}
