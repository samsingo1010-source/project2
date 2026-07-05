import { useEffect, useRef } from "react";

const GOLD = "#F5A800";
const GOLD_DIM = "#7a5200";

function HalftoneBackground() {
  return (
    <div
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `radial-gradient(circle, ${GOLD}22 1px, transparent 1px)`,
          backgroundSize: "28px 28px",
          opacity: 0.55,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 80% 60% at 50% 0%, #1a0e0040 0%, transparent 70%), 
                       radial-gradient(ellipse 60% 50% at 20% 80%, ${GOLD}18 0%, transparent 70%),
                       radial-gradient(ellipse 50% 40% at 80% 20%, ${GOLD}10 0%, transparent 70%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 60% 70% at 50% 100%, #0a0500 0%, transparent 60%)`,
        }}
      />
    </div>
  );
}

export function HalftoneGrid() {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "#080604", color: "#fff", fontFamily: "'Inter', sans-serif" }}
    >
      <HalftoneBackground />

      <header
        className="relative z-10 flex items-center justify-between px-8 py-4"
        style={{ borderBottom: "1px solid rgba(245,168,0,0.12)" }}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
            style={{ background: GOLD, color: "#000" }}
          >V</div>
          <span className="font-black text-lg tracking-widest uppercase">
            Vinny<span style={{ color: GOLD }}>VH</span>
          </span>
        </div>
        <nav className="flex items-center gap-8">
          <a className="text-sm font-semibold" style={{ color: GOLD }}>Home</a>
          <a className="text-sm text-white/50 font-semibold hover:text-white transition-colors">Leaderboard</a>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-12 pb-8">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-sm text-xs font-bold tracking-widest uppercase mb-8"
          style={{ background: `${GOLD}15`, border: `1px solid ${GOLD}40`, color: GOLD }}
        >
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: GOLD }} />
          $5,000 Monthly Leaderboard
        </div>

        <h1
          className="uppercase font-black leading-none tracking-tighter mb-6"
          style={{ fontSize: "clamp(56px, 10vw, 96px)", lineHeight: 0.92 }}
        >
          <span className="block">Compete.</span>
          <span
            className="block"
            style={{
              color: GOLD,
              textShadow: `0 0 40px ${GOLD}60, 0 0 80px ${GOLD}30`,
            }}
          >
            Get Paid.
          </span>
        </h1>

        <p className="text-white/50 text-lg max-w-md mb-10 leading-relaxed">
          Join VinnyVH's exclusive Gamba.com wager race. The more you play, the higher you climb.
        </p>

        <div className="flex gap-3">
          <a
            href="#"
            className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-wider uppercase"
            style={{
              background: GOLD,
              color: "#000",
              borderRadius: "2px",
              boxShadow: `0 0 24px ${GOLD}50`,
            }}
          >
            Sign Up on Gamba
          </a>
          <a
            href="#"
            className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-wider uppercase text-white/70"
            style={{
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "2px",
            }}
          >
            Leaderboard →
          </a>
        </div>

        <div
          className="mt-16 w-full max-w-2xl rounded-sm overflow-hidden"
          style={{ border: `1px solid ${GOLD}25` }}
        >
          <div
            className="px-6 py-3 flex items-center justify-between text-xs font-bold tracking-widest uppercase"
            style={{ background: `${GOLD}10`, borderBottom: `1px solid ${GOLD}20`, color: GOLD }}
          >
            <span>Top Wagerers This Month</span>
            <span style={{ color: "rgba(255,255,255,0.3)" }}>Prize Pool $5,000</span>
          </div>
          {["GoldRush99", "ViperKing", "LuckyAce7"].map((name, i) => (
            <div
              key={name}
              className="flex items-center gap-4 px-6 py-4"
              style={{
                background: i === 0 ? `${GOLD}08` : "transparent",
                borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.04)" : undefined,
              }}
            >
              <span
                className="w-7 h-7 rounded-sm flex items-center justify-center text-xs font-black"
                style={{
                  background: i === 0 ? GOLD : i === 1 ? "#94A3B8" : "#CD7C2F",
                  color: "#000",
                }}
              >
                {i + 1}
              </span>
              <span className="flex-1 font-semibold text-sm">{name}</span>
              <span className="text-white/40 text-xs">$42,{(8 - i * 2) * 1000 + 500} wagered</span>
              <span
                className="font-black text-sm"
                style={{ color: i === 0 ? GOLD : i === 1 ? "#94A3B8" : "#CD7C2F" }}
              >
                {["$1,500", "$1,000", "$750"][i]}
              </span>
            </div>
          ))}
        </div>
      </main>

      <footer
        className="relative z-10 px-8 py-5 flex items-center justify-between text-xs"
        style={{ borderTop: "1px solid rgba(245,168,0,0.10)", color: "rgba(255,255,255,0.3)" }}
      >
        <span>© 2026 VinnyVH</span>
        <span style={{ color: GOLD, fontWeight: 700 }}>Partner: Gamba.com</span>
      </footer>
    </div>
  );
}
