import { useEffect, useRef } from "react";

// ── Brand palette ──────────────────────────────────────────────────────────────
const ORANGE  = "255,80,0";
const PURPLE  = "120,50,240";
const GREEN   = "83,252,24";

// ── Types ──────────────────────────────────────────────────────────────────────
interface Star {
  x: number; y: number;
  size: number; opacity: number;
  twinkleSpeed: number; twinkleOffset: number;
  color: string;
}

interface Orb {
  baseX: number; baseY: number;        // fractional screen coords
  driftRX: number; driftRY: number;    // fractional drift radius
  driftSpeedX: number; driftSpeedY: number;
  driftOffX: number; driftOffY: number;
  radius: number;                      // fractional radius
  color: string;
  opacity: number;
  pulseSpeed: number; pulseOffset: number;
}

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  size: number;
  opacity: number;
  color: string;
  life: number; maxLife: number;
}

function randBetween(a: number, b: number) { return a + Math.random() * (b - a); }

function spawnParticle(w: number, h: number): Particle {
  const colors = [ORANGE, "255,140,30", "255,200,80", "200,120,255", "255,255,255"];
  return {
    x: Math.random() * w,
    y: h + 10,
    vx: randBetween(-0.3, 0.3),
    vy: randBetween(-0.6, -1.4),
    size: randBetween(1.0, 2.8),
    opacity: randBetween(0.4, 0.9),
    color: colors[Math.floor(Math.random() * colors.length)],
    life: 0,
    maxLife: randBetween(180, 420),
  };
}

export default function GalaxyBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number>(0);

  const starsRef     = useRef<Star[]>([]);
  const orbsRef      = useRef<Orb[]>([]);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── Stars ────────────────────────────────────────────────────────────────
    const STAR_COLORS = [
      "255,255,255", "200,220,255", "180,200,255",
      "255,120,40",  "255,160,80",  "255,80,20",   // orange-tinted stars
    ];
    starsRef.current = Array.from({ length: 280 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: randBetween(0.3, 1.8),
      opacity: randBetween(0.25, 0.85),
      twinkleSpeed: randBetween(0.004, 0.018),
      twinkleOffset: Math.random() * Math.PI * 2,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    }));

    // ── Orbs (large drifting glows) ──────────────────────────────────────────
    orbsRef.current = [
      // Bottom-left orange orb — the hero brand glow
      {
        baseX: 0.08, baseY: 0.78,
        driftRX: 0.06, driftRY: 0.05,
        driftSpeedX: 0.00018, driftSpeedY: 0.00012,
        driftOffX: 0, driftOffY: 1.5,
        radius: 0.36,
        color: ORANGE, opacity: 0.13,
        pulseSpeed: 0.00025, pulseOffset: 0,
      },
      // Top-right purple orb
      {
        baseX: 0.88, baseY: 0.14,
        driftRX: 0.07, driftRY: 0.06,
        driftSpeedX: 0.00015, driftSpeedY: 0.00020,
        driftOffX: 1.0, driftOffY: 0,
        radius: 0.38,
        color: PURPLE, opacity: 0.12,
        pulseSpeed: 0.00030, pulseOffset: 2.1,
      },
      // Centre-top faint orange  
      {
        baseX: 0.50, baseY: 0.05,
        driftRX: 0.10, driftRY: 0.04,
        driftSpeedX: 0.00010, driftSpeedY: 0.00008,
        driftOffX: 0.5, driftOffY: 0.8,
        radius: 0.30,
        color: ORANGE, opacity: 0.07,
        pulseSpeed: 0.00020, pulseOffset: 1.0,
      },
      // Bottom-right green accent (Kick brand)
      {
        baseX: 0.92, baseY: 0.85,
        driftRX: 0.05, driftRY: 0.05,
        driftSpeedX: 0.00022, driftSpeedY: 0.00016,
        driftOffX: 0.3, driftOffY: 2.0,
        radius: 0.22,
        color: GREEN, opacity: 0.055,
        pulseSpeed: 0.00028, pulseOffset: 3.5,
      },
      // Mid-left purple
      {
        baseX: 0.04, baseY: 0.42,
        driftRX: 0.04, driftRY: 0.08,
        driftSpeedX: 0.00012, driftSpeedY: 0.00018,
        driftOffX: 2.0, driftOffY: 0.2,
        radius: 0.26,
        color: PURPLE, opacity: 0.08,
        pulseSpeed: 0.00022, pulseOffset: 4.2,
      },
    ];

    // ── Particles ────────────────────────────────────────────────────────────
    const MAX_PARTICLES = 55;
    particlesRef.current = Array.from(
      { length: MAX_PARTICLES },
      () => {
        const p = spawnParticle(canvas.width, canvas.height);
        p.y = Math.random() * canvas.height; // scatter initial positions
        p.life = Math.random() * p.maxLife;
        return p;
      },
    );

    let t = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // ── Orbs ───────────────────────────────────────────────────────────────
      orbsRef.current.forEach((orb) => {
        const cx = (orb.baseX + orb.driftRX * Math.sin(t * orb.driftSpeedX + orb.driftOffX)) * w;
        const cy = (orb.baseY + orb.driftRY * Math.cos(t * orb.driftSpeedY + orb.driftOffY)) * h;
        const r  = orb.radius * Math.max(w, h);
        const pulse = 0.85 + 0.15 * Math.sin(t * orb.pulseSpeed * 60 + orb.pulseOffset);
        const alpha = orb.opacity * pulse;

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0,    `rgba(${orb.color},${(alpha * 1.8).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(${orb.color},${(alpha * 0.6).toFixed(3)})`);
        grad.addColorStop(0.70, `rgba(${orb.color},${(alpha * 0.15).toFixed(3)})`);
        grad.addColorStop(1,    `rgba(${orb.color},0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // ── Stars ───────────────────────────────────────────────────────────────
      starsRef.current.forEach((star) => {
        const twinkle = 0.5 + 0.5 * Math.sin(t * star.twinkleSpeed * 60 + star.twinkleOffset);
        const alpha   = star.opacity * (0.4 + 0.6 * twinkle);
        const radius  = star.size * (0.85 + 0.15 * twinkle);

        // Soft glow halo for bigger stars
        if (radius > 0.9) {
          const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, radius * 4);
          glow.addColorStop(0, `rgba(${star.color},${(alpha * 0.35).toFixed(3)})`);
          glow.addColorStop(1, `rgba(${star.color},0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(star.x, star.y, radius * 4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${star.color},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // ── Particles ──────────────────────────────────────────────────────────
      particlesRef.current.forEach((p, i) => {
        p.life++;
        p.x += p.vx;
        p.y += p.vy;

        const progress = p.life / p.maxLife;
        const fade = progress < 0.1
          ? progress / 0.1
          : progress > 0.8
            ? 1 - (progress - 0.8) / 0.2
            : 1;
        const alpha = p.opacity * fade;

        // Glow halo
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3.5);
        glow.addColorStop(0, `rgba(${p.color},${(alpha * 0.5).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${p.color},0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.fillStyle = `rgba(${p.color},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // Respawn when dead or off-screen
        if (p.life >= p.maxLife || p.y < -20) {
          particlesRef.current[i] = spawnParticle(w, h);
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
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}
