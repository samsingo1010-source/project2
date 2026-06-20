import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  opacity: number;
  twinkleSpeed: number;
  twinkleOffset: number;
  color: string;
}

interface Nebula {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  opacity: number;
}

const STAR_COLORS = [
  "255,255,255",
  "180,210,255",
  "200,220,255",
  "150,180,255",
  "220,240,255",
];

export default function GalaxyBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const starsRef = useRef<Star[]>([]);
  const nebulaeRef = useRef<Nebula[]>([]);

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

    const numStars = 320;
    starsRef.current = Array.from({ length: numStars }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      z: Math.random(),
      size: Math.random() * 1.6 + 0.2,
      opacity: Math.random() * 0.7 + 0.3,
      twinkleSpeed: Math.random() * 0.015 + 0.004,
      twinkleOffset: Math.random() * Math.PI * 2,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    }));

    nebulaeRef.current = [
      { x: 0.15, y: 0.25, rx: 0.28, ry: 0.22, color: "30,80,180", opacity: 0.12 },
      { x: 0.80, y: 0.65, rx: 0.32, ry: 0.26, color: "60,30,140", opacity: 0.10 },
      { x: 0.50, y: 0.10, rx: 0.40, ry: 0.18, color: "20,60,160", opacity: 0.08 },
      { x: 0.70, y: 0.90, rx: 0.30, ry: 0.20, color: "40,20,120", opacity: 0.09 },
      { x: 0.30, y: 0.75, rx: 0.22, ry: 0.28, color: "80,40,180", opacity: 0.07 },
    ];

    let t = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      nebulaeRef.current.forEach((neb) => {
        const gx = neb.x * w;
        const gy = neb.y * h;
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, neb.rx * w);
        grad.addColorStop(0, `rgba(${neb.color},${neb.opacity})`);
        grad.addColorStop(0.5, `rgba(${neb.color},${neb.opacity * 0.4})`);
        grad.addColorStop(1, `rgba(${neb.color},0)`);
        ctx.save();
        ctx.scale(1, neb.ry / neb.rx);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy * (neb.rx / neb.ry), neb.rx * w, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      starsRef.current.forEach((star) => {
        const twinkle = 0.5 + 0.5 * Math.sin(t * star.twinkleSpeed * 60 + star.twinkleOffset);
        const alpha = star.opacity * (0.5 + 0.5 * twinkle);
        const radius = star.size * (0.8 + 0.2 * twinkle);

        if (radius > 1.0) {
          const glow = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, radius * 3);
          glow.addColorStop(0, `rgba(${star.color},${alpha * 0.4})`);
          glow.addColorStop(1, `rgba(${star.color},0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(star.x, star.y, radius * 3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${star.color},${alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, radius, 0, Math.PI * 2);
        ctx.fill();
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
