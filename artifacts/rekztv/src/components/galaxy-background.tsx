import { useEffect, useRef } from "react";

const GOLD = "245,168,0";
const GOLD_WARM = "255,205,60";
const GOLD_HOT = "255,145,20";
const GOLD_BRIGHT = "255,235,100";
const GOLD_DEEP = "210,130,0";

interface Ember {
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  opacity: number;
  life: number; maxLife: number;
  color: string;
}

function spawnEmber(w: number, h: number): Ember {
  const colors = [GOLD, GOLD_WARM, GOLD_HOT, GOLD_BRIGHT, GOLD_DEEP];
  return {
    x: Math.random() * w,
    y: h + 5,
    vx: (Math.random() - 0.5) * 0.9,
    vy: -(0.5 + Math.random() * 2.0),
    size: 0.9 + Math.random() * 2.4,
    opacity: 0.5 + Math.random() * 0.5,
    life: 0,
    maxLife: 130 + Math.random() * 260,
    color: colors[Math.floor(Math.random() * colors.length)],
  };
}

export default function GalaxyBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const embersRef = useRef<Ember[]>([]);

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

    embersRef.current = Array.from({ length: 90 }, () => {
      const e = spawnEmber(canvas.width, canvas.height);
      e.y = Math.random() * canvas.height;
      e.life = Math.random() * e.maxLife;
      return e;
    });

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Bottom warm glow
      const bottomGlow = ctx.createRadialGradient(w * 0.5, h * 1.1, 0, w * 0.5, h * 1.1, w * 0.9);
      bottomGlow.addColorStop(0, "rgba(160,80,0,0.55)");
      bottomGlow.addColorStop(0.5, "rgba(100,45,0,0.18)");
      bottomGlow.addColorStop(1, "rgba(160,80,0,0)");
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, w, h);

      // Centre subtle glow
      const centreGlow = ctx.createRadialGradient(w * 0.5, h * 0.38, 0, w * 0.5, h * 0.38, w * 0.55);
      centreGlow.addColorStop(0, "rgba(245,168,0,0.06)");
      centreGlow.addColorStop(1, "rgba(245,168,0,0)");
      ctx.fillStyle = centreGlow;
      ctx.fillRect(0, 0, w, h);

      // Embers
      embersRef.current.forEach((e, i) => {
        e.life++;
        e.x += e.vx + Math.sin(e.life * 0.035 + i * 0.7) * 0.2;
        e.y += e.vy;

        const prog = e.life / e.maxLife;
        const fade = prog < 0.12 ? prog / 0.12 : prog > 0.72 ? 1 - (prog - 0.72) / 0.28 : 1;
        const alpha = e.opacity * fade;

        // Glow halo
        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.size * 6);
        glow.addColorStop(0, `rgba(${e.color},${(alpha * 0.55).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${e.color},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 6, 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.fillStyle = `rgba(${e.color},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();

        if (e.life >= e.maxLife || e.y < -10) {
          embersRef.current[i] = spawnEmber(w, h);
        }
      });

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
