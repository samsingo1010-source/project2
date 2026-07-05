import { useEffect, useRef } from "react";

const GOLD = "#F5A800";

interface Ember {
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  opacity: number;
  life: number; maxLife: number;
  color: string;
}

function spawnEmber(w: number, h: number): Ember {
  const colors = ["245,168,0", "255,200,60", "255,140,20", "255,230,100", "200,120,0"];
  return {
    x: Math.random() * w,
    y: h + 5,
    vx: (Math.random() - 0.5) * 0.8,
    vy: -(0.5 + Math.random() * 1.8),
    size: 0.8 + Math.random() * 2.2,
    opacity: 0.4 + Math.random() * 0.6,
    life: 0,
    maxLife: 140 + Math.random() * 260,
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

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const embers: Ember[] = Array.from({ length: 80 }, () => {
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
        e.x += e.vx + Math.sin(e.life * 0.04 + i) * 0.15;
        e.y += e.vy;

        const prog = e.life / e.maxLife;
        const fade = prog < 0.15 ? prog / 0.15 : prog > 0.75 ? 1 - (prog - 0.75) / 0.25 : 1;
        const alpha = e.opacity * fade;

        // glow halo
        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 5);
        glow.addColorStop(0, `rgba(${e.color},${(alpha * 0.45).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${e.color},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 5, 0, Math.PI * 2);
        ctx.fill();

        // core dot
        ctx.fillStyle = `rgba(${e.color},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();

        if (e.life >= e.maxLife || e.y < -10) {
          embers[i] = spawnEmber(w, h);
        }
      });

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 0,
          background: `radial-gradient(ellipse 80% 60% at 50% 100%, rgba(120,60,0,0.35) 0%, transparent 70%),
                       radial-gradient(ellipse 50% 40% at 50% 40%, rgba(245,168,0,0.06) 0%, transparent 60%)`,
        }}
      />
    </>
  );
}

export function EmberParticles() {
  return (
    <div
      className="min-h-screen flex flex-col relative overflow-hidden"
      style={{ background: "#030201", color: "#fff", fontFamily: "'Inter', sans-serif" }}
    >
      <EmberBackground />

      <header
        className="relative z-10 flex items-center justify-between px-8 py-5"
        style={{ borderBottom: "1px solid rgba(245,168,0,0.08)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
            style={{ background: `linear-gradient(135deg, ${GOLD}, #ff8c00)`, color: "#000" }}
          >V</div>
          <span className="font-black text-lg tracking-widest uppercase">
            Vinny<span style={{ color: GOLD }}>VH</span>
          </span>
        </div>
        <nav className="flex items-center gap-8">
          <a className="text-sm font-semibold" style={{ color: GOLD }}>Home</a>
          <a className="text-sm text-white/40 font-semibold">Leaderboard</a>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-8"
          style={{
            background: "rgba(245,168,0,0.08)",
            border: "1px solid rgba(245,168,0,0.25)",
            color: GOLD,
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: GOLD, boxShadow: `0 0 6px ${GOLD}` }}
          />
          $5,000 Monthly Leaderboard — Live
        </div>

        <h1
          className="uppercase font-black tracking-tighter mb-4"
          style={{ fontSize: "clamp(60px, 11vw, 104px)", lineHeight: 0.88 }}
        >
          <span
            className="block"
            style={{
              background: `linear-gradient(180deg, #ffffff 40%, rgba(255,255,255,0.55) 100%)`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Compete.
          </span>
          <span
            className="block"
            style={{
              background: `linear-gradient(180deg, ${GOLD} 0%, #ff8c00 70%, #c05000 100%)`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: `drop-shadow(0 0 30px ${GOLD}60)`,
            }}
          >
            Get Paid.
          </span>
        </h1>

        <p className="text-white/40 text-lg max-w-md mb-10 leading-relaxed">
          Join VinnyVH's exclusive Gamba.com wager race.<br />
          The more you play, the higher you climb.
        </p>

        <div className="flex gap-3 mb-16">
          <a
            href="#"
            className="inline-flex items-center justify-center h-13 px-8 font-bold text-sm tracking-wide rounded-full"
            style={{
              background: `linear-gradient(135deg, ${GOLD}, #e08000)`,
              color: "#000",
              boxShadow: `0 4px 30px ${GOLD}50`,
              height: "52px",
            }}
          >
            Sign Up on Gamba
          </a>
          <a
            href="#"
            className="inline-flex items-center justify-center px-8 font-bold text-sm tracking-wide rounded-full text-white/60"
            style={{
              border: "1px solid rgba(255,255,255,0.12)",
              height: "52px",
            }}
          >
            View Leaderboard →
          </a>
        </div>

        <div
          className="w-full max-w-lg rounded-2xl overflow-hidden"
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(245,168,0,0.15)",
            backdropFilter: "blur(12px)",
          }}
        >
          <div
            className="px-6 py-3 flex items-center justify-between text-xs font-bold tracking-widest uppercase"
            style={{
              borderBottom: "1px solid rgba(245,168,0,0.12)",
              color: GOLD,
            }}
          >
            <span>Top This Month</span>
            <span className="text-white/25 font-normal">Prize pool $5,000</span>
          </div>
          {["GoldRush99", "ViperKing", "LuckyAce7"].map((name, i) => (
            <div
              key={name}
              className="flex items-center gap-4 px-6 py-4 text-sm"
              style={{
                borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.04)" : undefined,
                background: i === 0 ? "rgba(245,168,0,0.05)" : undefined,
              }}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black"
                style={{
                  background: [
                    `linear-gradient(135deg, ${GOLD}, #e08000)`,
                    "linear-gradient(135deg, #94A3B8, #64748B)",
                    "linear-gradient(135deg, #CD7C2F, #8B4513)",
                  ][i],
                  color: "#000",
                  boxShadow: i === 0 ? `0 0 12px ${GOLD}60` : undefined,
                }}
              >
                {i + 1}
              </span>
              <span className="flex-1 font-semibold">{name}</span>
              <span className="text-white/30 text-xs">$42,{(8 - i * 2) * 1000 + 500}</span>
              <span
                className="font-black"
                style={{ color: [GOLD, "#94A3B8", "#CD7C2F"][i] }}
              >
                {["$1,500", "$1,000", "$750"][i]}
              </span>
            </div>
          ))}
        </div>
      </main>

      <footer
        className="relative z-10 px-8 py-4 flex items-center justify-between text-xs"
        style={{ borderTop: "1px solid rgba(245,168,0,0.07)", color: "rgba(255,255,255,0.2)" }}
      >
        <span>© 2026 VinnyVH. Gamble responsibly. 18+</span>
        <span style={{ color: GOLD, fontWeight: 700 }}>Partner: Gamba.com</span>
      </footer>
    </div>
  );
}
