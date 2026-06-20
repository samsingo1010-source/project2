import { useEffect, useRef } from "react";

export default function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const mouse = useRef({ x: -999, y: -999 });
  const current = useRef({ x: -999, y: -999 });
  const trail = useRef({ x: -999, y: -999 });
  const raf = useRef<number>(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", onMove);

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const tick = () => {
      // main glow — fast follow
      current.current.x = lerp(current.current.x, mouse.current.x, 0.12);
      current.current.y = lerp(current.current.y, mouse.current.y, 0.12);
      // trail glow — slower, lags behind
      trail.current.x = lerp(trail.current.x, mouse.current.x, 0.06);
      trail.current.y = lerp(trail.current.y, mouse.current.y, 0.06);

      if (glowRef.current) {
        glowRef.current.style.transform = `translate(${current.current.x}px, ${current.current.y}px)`;
      }
      if (trailRef.current) {
        trailRef.current.style.transform = `translate(${trail.current.x}px, ${trail.current.y}px)`;
      }

      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <>
      {/* trailing outer glow — large, dim, slow */}
      <div
        ref={trailRef}
        className="pointer-events-none fixed top-0 left-0 z-[1]"
        style={{
          width: 700,
          height: 700,
          marginLeft: -350,
          marginTop: -350,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(59,130,246,0.07) 0%, rgba(59,130,246,0.03) 40%, transparent 70%)",
          willChange: "transform",
        }}
      />
      {/* main glow — smaller, brighter, fast */}
      <div
        ref={glowRef}
        className="pointer-events-none fixed top-0 left-0 z-[1]"
        style={{
          width: 380,
          height: 380,
          marginLeft: -190,
          marginTop: -190,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(99,160,255,0.13) 0%, rgba(59,130,246,0.06) 45%, transparent 70%)",
          willChange: "transform",
        }}
      />
    </>
  );
}
