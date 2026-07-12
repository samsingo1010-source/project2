import { useEffect, useRef } from "react";

const GOLD = "#F5A800";

export function NeonScanlines() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    let raf: number;
    let t = 0;

    const draw = () => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      // Scanlines
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = `rgba(0,0,0,${y % 8 === 0 ? 0.18 : 0.05})`;
        ctx.fillRect(0, y, w, 2);
      }

      // Big top glow — gold
      const topGlow = ctx.createRadialGradient(w * 0.5, 0, 0, w * 0.5, 0, w * 0.7);
      topGlow.addColorStop(0, `rgba(245,168,0,${0.22 + 0.06 * Math.sin(t * 0.015)})`);
      topGlow.addColorStop(0.5, `rgba(245,168,0,${0.08 + 0.02 * Math.sin(t * 0.015)})`);
      topGlow.addColorStop(1, "rgba(245,168,0,0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, w, h);

      // Horizontal sweep streak
      const sy = h * 0.35 + Math.sin(t * 0.008) * 8;
      const sweep = ctx.createLinearGradient(0, sy, w, sy);
      sweep.addColorStop(0, "rgba(245,168,0,0)");
      sweep.addColorStop(0.4, `rgba(245,168,0,${0.12 + 0.04 * Math.sin(t * 0.02)})`);
      sweep.addColorStop(0.6, `rgba(245,168,0,${0.08 + 0.03 * Math.sin(t * 0.02)})`);
      sweep.addColorStop(1, "rgba(245,168,0,0)");
      ctx.fillStyle = sweep;
      ctx.fillRect(0, sy - 1, w, 3);

      t++;
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: "#040300", color: "#fff", fontFamily: "'Inter', sans-serif" }}>
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />

      <header className="relative z-10 flex items-center justify-between px-8 py-5"
        style={{ borderBottom: `1px solid ${GOLD}35` }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
            style={{ background: GOLD, color: "#000", boxShadow: `0 0 20px ${GOLD}90` }}>I</div>
          <span className="font-black text-lg tracking-widest uppercase"
            style={{ textShadow: `0 0 20px ${GOLD}60` }}>
            Invict<span style={{ color: GOLD }}>us</span>
          </span>
        </div>
        <nav className="flex items-center gap-8">
          <a className="text-sm font-bold tracking-wider uppercase" style={{ color: GOLD, textShadow: `0 0 12px ${GOLD}` }}>Home</a>
          <a className="text-sm text-white/35 font-bold tracking-wider uppercase">Leaderboard</a>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
        <div className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold tracking-widest uppercase mb-8"
          style={{ border: `1px solid ${GOLD}70`, color: GOLD, textShadow: `0 0 10px ${GOLD}`, boxShadow: `0 0 24px ${GOLD}30, inset 0 0 24px ${GOLD}08` }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD, boxShadow: `0 0 8px ${GOLD}` }} />
          Live — $5,000 Leaderboard
        </div>

        <h1 className="uppercase font-black tracking-tighter mb-6"
          style={{ fontSize: "clamp(52px, 9vw, 88px)", lineHeight: 0.9 }}>
          <span className="block" style={{ color: GOLD, textShadow: `0 0 40px ${GOLD}, 0 0 80px ${GOLD}60, 0 0 120px ${GOLD}30` }}>
            Compete.
          </span>
          <span className="block text-white" style={{ textShadow: "0 0 1px rgba(255,255,255,0.3)" }}>
            Get Paid.
          </span>
        </h1>

        <p className="text-white/40 text-base max-w-md mb-10 leading-relaxed tracking-wide">
          Join INVICTUS's exclusive Stake.com wager race.<br />The more you play, the higher you climb.
        </p>

        <div className="flex gap-3 mb-14">
          <a href="#" className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-widest uppercase"
            style={{ background: "transparent", border: `2px solid ${GOLD}`, color: GOLD,
              textShadow: `0 0 8px ${GOLD}`, boxShadow: `0 0 28px ${GOLD}50, inset 0 0 28px ${GOLD}12` }}>
            Sign Up on Stake
          </a>
          <a href="#" className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-widest uppercase"
            style={{ border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.4)" }}>
            Leaderboard →
          </a>
        </div>

        <div className="w-full max-w-xl" style={{ border: `1px solid ${GOLD}35`, boxShadow: `0 0 40px ${GOLD}15` }}>
          <div className="px-6 py-3 text-xs font-bold tracking-widest uppercase text-left"
            style={{ borderBottom: `1px solid ${GOLD}25`, color: GOLD, textShadow: `0 0 8px ${GOLD}60`, background: `${GOLD}12` }}>
            Top 3 This Month
          </div>
          {[["GoldRush99","$1,500"], ["ViperKing","$1,000"], ["LuckyAce7","$750"]].map(([name, prize], i) => (
            <div key={name} className="flex items-center gap-4 px-6 py-4 text-sm"
              style={{ background: i === 0 ? `${GOLD}08` : "transparent", borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.04)" : undefined }}>
              <span className="w-6 h-6 flex items-center justify-center text-xs font-black"
                style={{ color: [GOLD, "#94A3B8", "#CD7C2F"][i], border: `1px solid ${[GOLD, "#94A3B8", "#CD7C2F"][i]}60`,
                  textShadow: i === 0 ? `0 0 8px ${GOLD}` : undefined }}>{i + 1}</span>
              <span className="flex-1 font-semibold">{name}</span>
              <span className="font-black" style={{ color: [GOLD, "#94A3B8", "#CD7C2F"][i], textShadow: i === 0 ? `0 0 10px ${GOLD}80` : undefined }}>{prize}</span>
            </div>
          ))}
        </div>
      </main>

      <footer className="relative z-10 px-8 py-4 flex items-center justify-between text-xs"
        style={{ borderTop: `1px solid ${GOLD}20`, color: "rgba(255,255,255,0.25)" }}>
        <span>© 2026 INVICTUS. Gamble responsibly. 18+</span>
        <span style={{ color: GOLD, fontWeight: 700, textShadow: `0 0 8px ${GOLD}60` }}>Stake.com</span>
      </footer>
    </div>
  );
}
