import { useEffect, useRef } from "react";

const GOLD = "#F5A800";

interface Ember {
  x: number; y: number; vx: number; vy: number;
  size: number; opacity: number; life: number; maxLife: number; color: string;
}

function spawnEmber(w: number, h: number): Ember {
  const colors = ["245,168,0", "255,205,60", "255,145,20", "255,235,100", "210,130,0"];
  return {
    x: Math.random() * w, y: h + 5,
    vx: (Math.random() - 0.5) * 0.9,
    vy: -(0.5 + Math.random() * 2.0),
    size: 0.9 + Math.random() * 2.4,
    opacity: 0.5 + Math.random() * 0.5,
    life: 0, maxLife: 130 + Math.random() * 240,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}

function EmberBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const embers: Ember[] = Array.from({ length: 90 }, () => {
      const e = spawnEmber(canvas.width, canvas.height);
      e.y = Math.random() * canvas.height;
      e.life = Math.random() * e.maxLife;
      return e;
    });

    let raf: number;

    const draw = () => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);

      embers.forEach((e, i) => {
        e.life++;
        e.x += e.vx + Math.sin(e.life * 0.035 + i * 0.7) * 0.2;
        e.y += e.vy;

        const prog = e.life / e.maxLife;
        const fade = prog < 0.12 ? prog / 0.12 : prog > 0.72 ? 1 - (prog - 0.72) / 0.28 : 1;
        const alpha = e.opacity * fade;

        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 6);
        glow.addColorStop(0, `rgba(${e.color},${(alpha * 0.55).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${e.color},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${e.color},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();

        if (e.life >= e.maxLife || e.y < -10) embers[i] = spawnEmber(w, h);
      });

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />
      <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 0,
        background: `radial-gradient(ellipse 90% 55% at 50% 110%, rgba(160,80,0,0.55) 0%, transparent 65%),
                     radial-gradient(ellipse 60% 45% at 50% 35%, rgba(245,168,0,0.10) 0%, transparent 55%)` }} />
    </>
  );
}

export function EmberParticles() {
  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: "#040200", color: "#fff", fontFamily: "'Inter', sans-serif" }}>
      <EmberBackground />

      <header className="relative z-10 flex items-center justify-between px-8 py-5"
        style={{ borderBottom: `1px solid ${GOLD}18` }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
            style={{ background: `linear-gradient(135deg, ${GOLD}, #ff8c00)`, color: "#000", boxShadow: `0 0 16px ${GOLD}70` }}>I</div>
          <span className="font-black text-lg tracking-widest uppercase">
            Invict<span style={{ color: GOLD }}>us</span>
          </span>
        </div>
        <nav className="flex items-center gap-8">
          <a className="text-sm font-semibold" style={{ color: GOLD }}>Home</a>
          <a className="text-sm text-white/35 font-semibold">Leaderboard</a>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-8"
          style={{ background: `${GOLD}15`, border: `1px solid ${GOLD}40`, color: GOLD }}>
          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: GOLD, boxShadow: `0 0 6px ${GOLD}` }} />
          $5,000 Monthly Leaderboard — Live
        </div>

        <h1 className="uppercase font-black tracking-tighter mb-4"
          style={{ fontSize: "clamp(60px, 11vw, 104px)", lineHeight: 0.88 }}>
          <span className="block" style={{
            background: `linear-gradient(180deg, ${GOLD} 0%, #ffb300 45%, #e08000 100%)`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            filter: `drop-shadow(0 0 35px ${GOLD}80)`,
          }}>
            Compete.
          </span>
          <span className="block" style={{
            background: "linear-gradient(180deg, #ffffff 30%, rgba(255,255,255,0.65) 100%)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            Get Paid.
          </span>
        </h1>

        <p className="text-white/40 text-lg max-w-md mb-10 leading-relaxed">
          Join INVICTUS's exclusive Stake.com wager race.<br />The more you play, the higher you climb.
        </p>

        <div className="flex gap-3 mb-14">
          <a href="#" className="inline-flex items-center justify-center px-8 font-bold text-sm tracking-wide rounded-full"
            style={{ background: `linear-gradient(135deg, ${GOLD}, #e08000)`, color: "#000",
              boxShadow: `0 4px 30px ${GOLD}60, 0 0 60px ${GOLD}25`, height: "52px" }}>
            Sign Up on Stake
          </a>
          <a href="#" className="inline-flex items-center justify-center px-8 font-bold text-sm tracking-wide rounded-full text-white/55"
            style={{ border: "1px solid rgba(255,255,255,0.12)", height: "52px" }}>
            View Leaderboard →
          </a>
        </div>

        <div className="w-full max-w-lg rounded-2xl overflow-hidden"
          style={{ background: "rgba(255,255,255,0.025)", border: `1px solid ${GOLD}25`, backdropFilter: "blur(12px)" }}>
          <div className="px-6 py-3 flex items-center justify-between text-xs font-bold tracking-widest uppercase"
            style={{ borderBottom: `1px solid ${GOLD}18`, color: GOLD }}>
            <span>Top This Month</span>
            <span className="text-white/25 font-normal">Prize pool $5,000</span>
          </div>
          {[["GoldRush99","$1,500"],["ViperKing","$1,000"],["LuckyAce7","$750"]].map(([name, prize], i) => (
            <div key={name} className="flex items-center gap-4 px-6 py-4 text-sm"
              style={{ borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.04)" : undefined,
                background: i === 0 ? `${GOLD}07` : undefined }}>
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black"
                style={{ background: [`linear-gradient(135deg, ${GOLD}, #e08000)`, "linear-gradient(135deg, #94A3B8, #64748B)", "linear-gradient(135deg, #CD7C2F, #8B4513)"][i],
                  color: "#000", boxShadow: i === 0 ? `0 0 14px ${GOLD}70` : undefined }}>{i + 1}</span>
              <span className="flex-1 font-semibold">{name}</span>
              <span className="font-black" style={{ color: [GOLD, "#94A3B8", "#CD7C2F"][i],
                filter: i === 0 ? `drop-shadow(0 0 6px ${GOLD}80)` : undefined }}>{prize}</span>
            </div>
          ))}
        </div>
      </main>

      <footer className="relative z-10 px-8 py-4 flex items-center justify-between text-xs"
        style={{ borderTop: `1px solid ${GOLD}10`, color: "rgba(255,255,255,0.2)" }}>
        <span>© 2026 INVICTUS. Gamble responsibly. 18+</span>
        <span style={{ color: GOLD, fontWeight: 700 }}>Partner: Stake.com</span>
      </footer>
    </div>
  );
}
