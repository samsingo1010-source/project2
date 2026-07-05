import { useEffect, useRef } from "react";

interface Orb {
  baseX: number; baseY: number;
  driftRX: number; driftRY: number;
  driftSpeedX: number; driftSpeedY: number;
  driftOffX: number; driftOffY: number;
  radius: number;
  opacity: number;
  pulseSpeed: number; pulseOffset: number;
}

interface Spark {
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  opacity: number;
  life: number; maxLife: number;
}

function randBetween(a: number, b: number) { return a + Math.random() * (b - a); }

function spawnSpark(w: number, h: number): Spark {
  return {
    x: Math.random() * w,
    y: h + 5,
    vx: (Math.random() - 0.5) * 0.5,
    vy: -(0.3 + Math.random() * 1.1),
    size: randBetween(0.8, 1.8),
    opacity: randBetween(0.4, 0.85),
    life: 0,
    maxLife: randBetween(160, 380),
  };
}

interface Props {
  /** RGB triplet e.g. "245,168,0" for gold, "75,222,150" for mint */
  color?: string;
}

export default function GalaxyBackground({ color = "245,168,0" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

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

    const c = color;

    // Drifting orbs
    const orbs: Orb[] = [
      { baseX: 0.50, baseY: -0.05, driftRX: 0.10, driftRY: 0.06, driftSpeedX: 0.00012, driftSpeedY: 0.00009, driftOffX: 0, driftOffY: 0, radius: 0.48, opacity: 0.22, pulseSpeed: 0.00025, pulseOffset: 0 },
      { baseX: 0.15, baseY: 0.75,  driftRX: 0.07, driftRY: 0.06, driftSpeedX: 0.00016, driftSpeedY: 0.00011, driftOffX: 1, driftOffY: 0.5, radius: 0.30, opacity: 0.14, pulseSpeed: 0.00030, pulseOffset: 1.8 },
      { baseX: 0.88, baseY: 0.80,  driftRX: 0.06, driftRY: 0.07, driftSpeedX: 0.00014, driftSpeedY: 0.00018, driftOffX: 2, driftOffY: 1.2, radius: 0.26, opacity: 0.11, pulseSpeed: 0.00022, pulseOffset: 3.5 },
      { baseX: 0.05, baseY: 0.30,  driftRX: 0.04, driftRY: 0.08, driftSpeedX: 0.00010, driftSpeedY: 0.00015, driftOffX: 0.8, driftOffY: 2.1, radius: 0.20, opacity: 0.09, pulseSpeed: 0.00028, pulseOffset: 5.0 },
    ];

    // Floating sparks
    const MAX_SPARKS = 50;
    const sparks: Spark[] = Array.from({ length: MAX_SPARKS }, () => {
      const s = spawnSpark(canvas.width, canvas.height);
      s.y = Math.random() * canvas.height;
      s.life = Math.random() * s.maxLife;
      return s;
    });

    // Sweeping beam state
    let beamX = -0.3;
    const beamSpeed = 0.00018;

    let t = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // ── Drifting orbs ──────────────────────────────────────────────────────
      orbs.forEach((orb) => {
        const cx = (orb.baseX + orb.driftRX * Math.sin(t * orb.driftSpeedX * 60 + orb.driftOffX)) * w;
        const cy = (orb.baseY + orb.driftRY * Math.cos(t * orb.driftSpeedY * 60 + orb.driftOffY)) * h;
        const r = orb.radius * Math.max(w, h);
        const pulse = 0.80 + 0.20 * Math.sin(t * orb.pulseSpeed * 60 + orb.pulseOffset);
        const alpha = orb.opacity * pulse;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0,    `rgba(${c},${(alpha * 1.9).toFixed(3)})`);
        grad.addColorStop(0.30, `rgba(${c},${(alpha * 0.6).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(${c},${(alpha * 0.12).toFixed(3)})`);
        grad.addColorStop(1,    `rgba(${c},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // ── Sweeping light beam ────────────────────────────────────────────────
      beamX += beamSpeed;
      if (beamX > 1.3) beamX = -0.3;

      const bx = beamX * w;
      const beamW = w * 0.18;
      const beam = ctx.createLinearGradient(bx - beamW, 0, bx + beamW, 0);
      beam.addColorStop(0,    `rgba(${c},0)`);
      beam.addColorStop(0.45, `rgba(${c},${(0.055 * Math.max(0, Math.sin(beamX * Math.PI))).toFixed(3)})`);
      beam.addColorStop(0.55, `rgba(${c},${(0.09  * Math.max(0, Math.sin(beamX * Math.PI))).toFixed(3)})`);
      beam.addColorStop(1,    `rgba(${c},0)`);
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);

      // ── Floating sparks ────────────────────────────────────────────────────
      sparks.forEach((s, i) => {
        s.life++;
        s.x += s.vx + Math.sin(s.life * 0.04 + i * 0.9) * 0.12;
        s.y += s.vy;

        const prog = s.life / s.maxLife;
        const fade = prog < 0.1 ? prog / 0.1 : prog > 0.78 ? 1 - (prog - 0.78) / 0.22 : 1;
        const alpha = s.opacity * fade;

        const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size * 4);
        glow.addColorStop(0, `rgba(${c},${(alpha * 0.5).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${c},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();

        if (s.life >= s.maxLife || s.y < -15) {
          sparks[i] = spawnSpark(w, h);
        }
      });

      t++;
      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [color]);

  return (
    <div className="fixed inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
      {/* Static halftone dot grid */}
      <div style={{
        position: "absolute", inset: 0,
        backgroundImage: `radial-gradient(circle, rgba(${color},0.28) 1px, transparent 1px)`,
        backgroundSize: "28px 28px",
      }} />

      {/* Vignette */}
      <div style={{
        position: "absolute", inset: 0,
        background: "linear-gradient(180deg, rgba(6,4,1,0) 0%, rgba(6,4,1,0.50) 50%, rgba(6,4,1,0.90) 100%)",
      }} />

      {/* Animated canvas layer */}
      <canvas
        ref={canvasRef}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
    </div>
  );
}
