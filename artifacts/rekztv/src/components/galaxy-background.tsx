export default function GalaxyBackground() {
  return (
    <div className="fixed inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
      {/* Halftone dot grid */}
      <div style={{
        position: "absolute",
        inset: 0,
        backgroundImage: "radial-gradient(circle, rgba(245,168,0,0.32) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }} />

      {/* Top-centre gold bloom */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(ellipse 75% 55% at 50% -5%, rgba(245,168,0,0.38) 0%, transparent 65%)`,
      }} />

      {/* Bottom-left warm accent */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(ellipse 55% 45% at 15% 85%, rgba(245,168,0,0.18) 0%, transparent 60%)`,
      }} />

      {/* Bottom-right accent */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: `radial-gradient(ellipse 45% 38% at 88% 90%, rgba(245,168,0,0.12) 0%, transparent 55%)`,
      }} />

      {/* Vignette — fade dots out toward bottom so text stays readable */}
      <div style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(180deg, rgba(6,4,1,0) 0%, rgba(6,4,1,0.55) 50%, rgba(6,4,1,0.92) 100%)",
      }} />
    </div>
  );
}
