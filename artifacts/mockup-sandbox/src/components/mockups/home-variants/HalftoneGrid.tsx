const GOLD = "#F5A800";

function HalftoneBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }}>
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: `radial-gradient(circle, ${GOLD}35 1px, transparent 1px)`,
        backgroundSize: "28px 28px",
      }} />
      <div style={{
        position: "absolute", inset: 0,
        background: `radial-gradient(ellipse 70% 60% at 50% -10%, ${GOLD}40 0%, transparent 65%),
                     radial-gradient(ellipse 55% 45% at 15% 80%, ${GOLD}20 0%, transparent 60%),
                     radial-gradient(ellipse 45% 40% at 85% 85%, ${GOLD}15 0%, transparent 55%)`,
      }} />
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, rgba(8,6,0,0) 0%, rgba(8,6,0,0.65) 55%, rgba(8,6,0,0.92) 100%)",
      }} />
    </div>
  );
}

export function HalftoneGrid() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#09070a", color: "#fff", fontFamily: "'Inter', sans-serif" }}>
      <HalftoneBackground />

      <header className="relative z-10 flex items-center justify-between px-8 py-4"
        style={{ borderBottom: `1px solid ${GOLD}30` }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
            style={{ background: GOLD, color: "#000" }}>I</div>
          <span className="font-black text-lg tracking-widest uppercase">
            Invict<span style={{ color: GOLD }}>us</span>
          </span>
        </div>
        <nav className="flex items-center gap-8">
          <a className="text-sm font-bold tracking-wider" style={{ color: GOLD }}>Home</a>
          <a className="text-sm text-white/40 font-semibold">Leaderboard</a>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-10 pb-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-sm text-xs font-bold tracking-widest uppercase mb-8"
          style={{ background: `${GOLD}20`, border: `1px solid ${GOLD}60`, color: GOLD }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: GOLD }} />
          $5,000 Monthly Leaderboard
        </div>

        <h1 className="uppercase font-black tracking-tighter mb-6"
          style={{ fontSize: "clamp(56px, 10vw, 96px)", lineHeight: 0.92 }}>
          <span className="block" style={{ color: GOLD, textShadow: `0 0 60px ${GOLD}70, 0 0 120px ${GOLD}30` }}>
            Compete.
          </span>
          <span className="block text-white">Get Paid.</span>
        </h1>

        <p className="text-white/50 text-lg max-w-md mb-10 leading-relaxed">
          Join INVICTUS's exclusive Stake.com wager race. The more you play, the higher you climb.
        </p>

        <div className="flex gap-3 mb-12">
          <a href="#" className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-wider uppercase"
            style={{ background: GOLD, color: "#000", borderRadius: "2px", boxShadow: `0 0 28px ${GOLD}60, 0 4px 0 #a06800` }}>
            Sign Up on Stake
          </a>
          <a href="#" className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-wider uppercase text-white/60"
            style={{ border: `1px solid ${GOLD}30`, borderRadius: "2px" }}>
            Leaderboard →
          </a>
        </div>

        <div className="w-full max-w-2xl rounded-sm overflow-hidden" style={{ border: `1px solid ${GOLD}35` }}>
          <div className="px-6 py-3 flex items-center justify-between text-xs font-bold tracking-widest uppercase"
            style={{ background: `${GOLD}15`, borderBottom: `1px solid ${GOLD}25`, color: GOLD }}>
            <span>Top Wagerers This Month</span>
            <span style={{ color: "rgba(255,255,255,0.3)", fontWeight: 400 }}>Prize Pool $5,000</span>
          </div>
          {[["GoldRush99","$1,500","$42,500"], ["ViperKing","$1,000","$38,200"], ["LuckyAce7","$750","$35,100"]].map(([name, prize, wagered], i) => (
            <div key={name} className="flex items-center gap-4 px-6 py-4"
              style={{ background: i === 0 ? `${GOLD}10` : "transparent", borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.04)" : undefined }}>
              <span className="w-7 h-7 rounded-sm flex items-center justify-center text-xs font-black"
                style={{ background: [GOLD, "#94A3B8", "#CD7C2F"][i], color: "#000" }}>{i + 1}</span>
              <span className="flex-1 font-semibold text-sm">{name}</span>
              <span className="text-white/30 text-xs">{wagered} wagered</span>
              <span className="font-black text-sm" style={{ color: [GOLD, "#94A3B8", "#CD7C2F"][i] }}>{prize}</span>
            </div>
          ))}
        </div>
      </main>

      <footer className="relative z-10 px-8 py-4 flex items-center justify-between text-xs"
        style={{ borderTop: `1px solid ${GOLD}20`, color: "rgba(255,255,255,0.3)" }}>
        <span>© 2026 INVICTUS</span>
        <span style={{ color: GOLD, fontWeight: 700 }}>Partner: Stake.com</span>
      </footer>
    </div>
  );
}
