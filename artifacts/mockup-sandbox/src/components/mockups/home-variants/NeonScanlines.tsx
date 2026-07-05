import { useEffect, useRef } from "react";

const GOLD = "#F5A800";

export function NeonScanlines() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    let raf: number;
    let t = 0;

    const draw = () => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      // Scanlines
      for (let y = 0; y < h; y += 4) {
        ctx.fillStyle = `rgba(0,0,0,${y % 8 === 0 ? 0.22 : 0.06})`;
        ctx.fillRect(0, y, w, 2);
      }

      // Horizontal neon streak
      const streakY = h * 0.38 + Math.sin(t * 0.008) * 6;
      const streak = ctx.createLinearGradient(0, streakY, w, streakY);
      streak.addColorStop(0, "rgba(245,168,0,0)");
      streak.addColorStop(0.3, `rgba(245,168,0,${0.04 + 0.02 * Math.sin(t * 0.02)})`);
      streak.addColorStop(0.5, `rgba(245,168,0,${0.08 + 0.03 * Math.sin(t * 0.02)})`);
      streak.addColorStop(0.7, `rgba(245,168,0,${0.04 + 0.02 * Math.sin(t * 0.02)})`);
      streak.addColorStop(1, "rgba(245,168,0,0)");
      ctx.fillStyle = streak;
      ctx.fillRect(0, streakY - 1, w, 3);

      // Corner glows
      const tl = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
      tl.addColorStop(0, `rgba(245,168,0,${0.06 + 0.02 * Math.sin(t * 0.01)})`);
      tl.addColorStop(1, "rgba(245,168,0,0)");
      ctx.fillStyle = tl;
      ctx.fillRect(0, 0, w, h);

      const br = ctx.createRadialGradient(w, h, 0, w, h, w * 0.45);
      br.addColorStop(0, `rgba(245,168,0,${0.04 + 0.015 * Math.sin(t * 0.013 + 1)})`);
      br.addColorStop(1, "rgba(245,168,0,0)");
      ctx.fillStyle = br;
      ctx.fillRect(0, 0, w, h);

      t++;
      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: "#050505", color: "#fff", fontFamily: "'Inter', sans-serif" }}
    >
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />

      <header
        className="relative z-10 flex items-center justify-between px-8 py-5"
        style={{ borderBottom: `1px solid ${GOLD}22` }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
            style={{
              background: GOLD,
              color: "#000",
              boxShadow: `0 0 16px ${GOLD}80`,
            }}
          >V</div>
          <span
            className="font-black text-lg tracking-widest uppercase"
            style={{ textShadow: `0 0 20px ${GOLD}50` }}
          >
            Vinny<span style={{ color: GOLD }}>VH</span>
          </span>
        </div>
        <nav className="flex items-center gap-8">
          <a className="text-sm font-bold tracking-wider uppercase" style={{ color: GOLD, textShadow: `0 0 12px ${GOLD}60` }}>Home</a>
          <a className="text-sm text-white/40 font-bold tracking-wider uppercase">Leaderboard</a>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-12">

        <div
          className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold tracking-widest uppercase mb-8"
          style={{
            border: `1px solid ${GOLD}50`,
            color: GOLD,
            textShadow: `0 0 10px ${GOLD}80`,
            boxShadow: `0 0 20px ${GOLD}20, inset 0 0 20px ${GOLD}05`,
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: GOLD, boxShadow: `0 0 6px ${GOLD}` }} />
          Live — $5,000 Leaderboard
        </div>

        <h1
          className="uppercase font-black tracking-tighter mb-6"
          style={{
            fontSize: "clamp(52px, 9vw, 88px)",
            lineHeight: 0.9,
            textShadow: "0 0 1px rgba(255,255,255,0.2)",
          }}
        >
          <span className="block text-white">Compete.</span>
          <span
            className="block"
            style={{
              color: GOLD,
              textShadow: `0 0 30px ${GOLD}90, 0 0 60px ${GOLD}50, 0 0 100px ${GOLD}25`,
            }}
          >
            Get Paid.
          </span>
        </h1>

        <p className="text-white/40 text-base max-w-md mb-10 leading-relaxed tracking-wide">
          Join VinnyVH's exclusive Gamba.com wager race.<br />
          The more you play, the higher you climb.
        </p>

        <div className="flex gap-3 mb-16">
          <a
            href="#"
            className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-widest uppercase"
            style={{
              background: "transparent",
              border: `1px solid ${GOLD}`,
              color: GOLD,
              textShadow: `0 0 8px ${GOLD}`,
              boxShadow: `0 0 20px ${GOLD}35, inset 0 0 20px ${GOLD}10`,
            }}
          >
            Sign Up on Gamba
          </a>
          <a
            href="#"
            className="inline-flex items-center justify-center h-12 px-8 font-bold text-sm tracking-widest uppercase"
            style={{
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.4)",
            }}
          >
            Leaderboard →
          </a>
        </div>

        <div
          className="w-full max-w-xl"
          style={{ border: `1px solid ${GOLD}20`, boxShadow: `0 0 40px ${GOLD}10` }}
        >
          <div
            className="px-6 py-3 text-xs font-bold tracking-widest uppercase text-left"
            style={{
              borderBottom: `1px solid ${GOLD}20`,
              color: GOLD,
              textShadow: `0 0 8px ${GOLD}60`,
              background: `${GOLD}08`,
            }}
          >
            Top 3 This Month
          </div>
          {["GoldRush99", "ViperKing", "LuckyAce7"].map((name, i) => (
            <div
              key={name}
              className="flex items-center gap-4 px-6 py-4 text-sm"
              style={{
                background: i === 0 ? `${GOLD}06` : "transparent",
                borderBottom: i < 2 ? `1px solid rgba(255,255,255,0.04)` : undefined,
              }}
            >
              <span
                className="w-6 h-6 flex items-center justify-center text-xs font-black"
                style={{
                  color: [GOLD, "#94A3B8", "#CD7C2F"][i],
                  textShadow: i === 0 ? `0 0 8px ${GOLD}` : undefined,
                  border: `1px solid ${[GOLD, "#94A3B8", "#CD7C2F"][i]}50`,
                }}
              >
                {i + 1}
              </span>
              <span className="flex-1 font-semibold">{name}</span>
              <span
                className="font-black"
                style={{
                  color: [GOLD, "#94A3B8", "#CD7C2F"][i],
                  textShadow: i === 0 ? `0 0 10px ${GOLD}80` : undefined,
                }}
              >
                {["$1,500", "$1,000", "$750"][i]}
              </span>
            </div>
          ))}
        </div>
      </main>

      <footer
        className="relative z-10 px-8 py-4 flex items-center justify-between text-xs"
        style={{ borderTop: `1px solid ${GOLD}12`, color: "rgba(255,255,255,0.25)" }}
      >
        <span>© 2026 VinnyVH. Gamble responsibly. 18+</span>
        <span style={{ color: GOLD, fontWeight: 700, textShadow: `0 0 8px ${GOLD}60` }}>Gamba.com</span>
      </footer>
    </div>
  );
}
