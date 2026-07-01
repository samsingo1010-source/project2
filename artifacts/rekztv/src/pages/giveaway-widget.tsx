import { useState, useEffect, useCallback, useRef } from "react";

interface GiveawayEntry {
  id: number;
  username: string;
  profilePic: string | null;
  wonAt: string | null;
}
interface Giveaway {
  id: number;
  keyword: string;
  status: "active" | "stopped" | "complete";
}
interface Winner {
  id: number;
  username: string;
  profilePic: string | null;
  wonAt: string;
  keyword: string;
  stakeUsername: string | null;
}

// ── Colour tokens ──────────────────────────────────────────────────────────────
const C = {
  bg:      "rgba(6,6,10,0.94)",
  border:  "rgba(255,255,255,0.13)",
  surface: "rgba(255,255,255,0.05)",
  muted:   "rgba(255,255,255,0.38)",
  label:   "rgba(255,255,255,0.55)",
  white:   "#fff",
  green:   "#53FC18",
  gold:    "#facc15",
  goldDim: "rgba(250,204,21,0.18)",
  primary: "#7c3aed",
  primaryDim: "rgba(124,58,237,0.22)",
};

// ── Avatar ──────────────────────────────────────────────────────────────────────
function Avatar({ username, size = 48, profilePic }: { username: string; size?: number; profilePic: string | null }) {
  const [err, setErr] = useState(false);
  const hue = [...username].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const src = profilePic ? `/api/proxy-image?url=${encodeURIComponent(profilePic)}` : null;
  if (src && !err) {
    return (
      <img src={src} alt={username} onError={() => setErr(true)}
        style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover",
          border: "2px solid rgba(255,255,255,0.2)", flexShrink: 0 }} />
    );
  }
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%", flexShrink: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      background: `hsl(${hue},55%,35%)`, border: "2px solid rgba(255,255,255,0.2)",
      color: "#fff", fontWeight: 800, fontSize: size * 0.36,
    }}>
      {username.slice(0, 2).toUpperCase()}
    </div>
  );
}

// ── Slot reel (horizontal, lightweight) ────────────────────────────────────────
// 7 items × 64 px = 448 px → fills the card width exactly, no padding needed
const ITEM_W   = 64;
const VISIBLE  = 7;
const CENTER   = 3;
const REEL_H   = 64; // px, fits in the compact content area

function SlotReel({
  entries,
  winner,
  rolling,
  duration,
  onDone,
}: {
  entries: GiveawayEntry[];
  winner: GiveawayEntry | null;
  rolling: boolean;
  duration: number;
  onDone: () => void;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const animRef  = useRef<number | null>(null);
  const totalW   = VISIBLE * ITEM_W;

  const pool = entries.length > 0 ? entries : [];
  const reel = pool.length === 0 ? [] : Array.from({ length: Math.max(pool.length, 15) }, (_, i) => pool[i % pool.length]);

  const copies = 6;
  const fullReel = Array.from({ length: copies }, () => reel).flat();

  useEffect(() => {
    if (!rolling || !winner || reel.length === 0) return;

    const winnerIdx = reel.findIndex((e) => e.username === winner.username);
    if (winnerIdx < 0) { onDone(); return; }

    const INITIAL_V = 2400;
    const totalDist = INITIAL_V * (duration / 1000) / 4;
    const winnerPos  = (copies - 1) * reel.length + winnerIdx;
    const targetX    = -(winnerPos - CENTER) * ITEM_W;
    const startTime  = performance.now();

    if (innerRef.current) innerRef.current.style.transform = "translateX(0px)";

    const animate = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      if (innerRef.current) innerRef.current.style.transform = `translateX(${eased * targetX}px)`;
      if (t < 1) animRef.current = requestAnimationFrame(animate);
      else onDone();
    };
    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [rolling]);

  if (pool.length === 0) return null;

  return (
    <div style={{ position: "relative", width: totalW, height: REEL_H, overflow: "hidden", borderRadius: 8 }}>
      {/* fades */}
      <div style={{ position: "absolute", inset: 0, left: 0, width: ITEM_W, zIndex: 2, pointerEvents: "none",
        background: `linear-gradient(to right, ${C.bg}, transparent)` }} />
      <div style={{ position: "absolute", inset: 0, left: "auto", right: 0, width: ITEM_W, zIndex: 2, pointerEvents: "none",
        background: `linear-gradient(to left, ${C.bg}, transparent)` }} />
      {/* center spotlight */}
      <div style={{
        position: "absolute", top: 3, bottom: 3, left: CENTER * ITEM_W, width: ITEM_W, zIndex: 3,
        border: `1px solid ${C.primary}66`, borderRadius: 6, background: C.primaryDim, pointerEvents: "none",
      }} />
      {/* reel */}
      <div ref={innerRef} style={{ position: "absolute", top: 0, left: 0, display: "flex", alignItems: "center", height: REEL_H, willChange: "transform" }}>
        {fullReel.map((e, i) => (
          <div key={i} style={{ width: ITEM_W, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, flexShrink: 0 }}>
            <Avatar username={e.username} profilePic={e.profilePic} size={36} />
            <span style={{ fontSize: 8, fontWeight: 700, color: C.label, maxWidth: ITEM_W - 6,
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {e.username}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Continuously scrolling entry preview ───────────────────────────────────────
const SCROLL_ITEM_W = 58;
const SCROLL_SPEED  = 40; // px per second

function ScrollingReel({ entries }: { entries: GiveawayEntry[] }) {
  if (entries.length === 0) {
    return (
      <div style={{ height: REEL_H, display: "flex", alignItems: "center", justifyContent: "center", width: "100%" }}>
        <span style={{ color: C.muted, fontSize: 10, fontWeight: 600 }}>Waiting for entries…</span>
      </div>
    );
  }

  // Always fill at least 3× the card width so the loop looks seamless even
  // with very few entries (e.g. 1 entry would otherwise leave huge gaps).
  const CARD_W   = VISIBLE * ITEM_W; // 448
  const minItems = Math.ceil((CARD_W * 3) / SCROLL_ITEM_W);
  const filled: GiveawayEntry[] = [];
  while (filled.length < minItems) filled.push(...entries);

  // Double the filled array — CSS animation scrolls exactly -50% for a
  // seamless infinite loop.
  const doubled  = [...filled, ...filled];
  const totalW   = filled.length * SCROLL_ITEM_W;
  const duration = totalW / SCROLL_SPEED;

  return (
    <div style={{ position: "relative", overflow: "hidden", height: REEL_H, width: "100%" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 40, zIndex: 2, pointerEvents: "none",
        background: `linear-gradient(to right, ${C.bg}, transparent)` }} />
      <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 40, zIndex: 2, pointerEvents: "none",
        background: `linear-gradient(to left, ${C.bg}, transparent)` }} />
      <div style={{
        display: "flex", alignItems: "center", height: REEL_H,
        width: doubled.length * SCROLL_ITEM_W,
        animation: `gw-scroll ${duration.toFixed(1)}s linear infinite`,
        willChange: "transform",
      }}>
        {doubled.map((e, i) => (
          <div key={i} style={{ width: SCROLL_ITEM_W, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
            <Avatar username={e.username} profilePic={e.profilePic} size={34} />
            <span style={{ fontSize: 8, fontWeight: 700, color: C.muted, textAlign: "center",
              maxWidth: SCROLL_ITEM_W - 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {e.username}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Sparkle CSS animation (injected once) ─────────────────────────────────────
const STYLE = `
@keyframes gw-pulse  { 0%,100%{opacity:.6} 50%{opacity:1} }
@keyframes gw-glow   { 0%,100%{box-shadow:0 0 18px 4px rgba(250,204,21,0.25)} 50%{box-shadow:0 0 32px 10px rgba(250,204,21,0.55)} }
@keyframes gw-in     { from{opacity:0;transform:scale(.88) translateY(6px)} to{opacity:1;transform:scale(1) translateY(0)} }
@keyframes gw-badge  { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
@keyframes gw-scroll { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
`;

// ── Main widget ────────────────────────────────────────────────────────────────
type Phase = "idle" | "active" | "rolling" | "reveal";

export default function GiveawayWidget() {
  const [giveaway,    setGiveaway]    = useState<Giveaway | null>(null);
  const [entries,     setEntries]     = useState<GiveawayEntry[]>([]);
  const [phase,       setPhase]       = useState<Phase>("idle");
  const [rollEntries, setRollEntries] = useState<GiveawayEntry[]>([]);
  const [winner,      setWinner]      = useState<Winner | null>(null);
  const [pendingEntry, setPendingEntry] = useState<GiveawayEntry | null>(null);
  const [revealVisible, setRevealVisible] = useState(false);

  const prevWinnerCount = useRef(0);
  const revealTimer     = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchState = useCallback(async () => {
    try {
      const [curRes, winRes] = await Promise.all([
        fetch("/api/giveaway/current"),
        fetch("/api/giveaway/winners"),
      ]);
      if (!curRes.ok || !winRes.ok) return;

      const curData = (await curRes.json()) as { giveaway: Giveaway | null; entries: GiveawayEntry[] };
      const winData = (await winRes.json()) as { winners: Winner[] };

      setGiveaway(curData.giveaway);
      const liveEntries = curData.entries.filter((e) => !e.wonAt);
      setEntries(liveEntries);

      const latestWinner = winData.winners[0] ?? null;
      const newCount = winData.winners.length;

      // Detect a newly crowned winner → trigger roll animation
      if (newCount > prevWinnerCount.current && latestWinner) {
        prevWinnerCount.current = newCount;

        // Snapshot all entries (include winner so reel has them)
        const snap = curData.entries.filter((e) => !e.wonAt || e.username === latestWinner.username);
        const asEntry: GiveawayEntry = {
          id: latestWinner.id,
          username: latestWinner.username,
          profilePic: latestWinner.profilePic,
          wonAt: latestWinner.wonAt,
        };
        const snapWithWinner = snap.some((e) => e.username === latestWinner.username)
          ? snap
          : [asEntry, ...snap];

        setRollEntries(snapWithWinner.length > 1 ? snapWithWinner : liveEntries.length > 0 ? liveEntries : [asEntry]);
        setPendingEntry(asEntry);
        setWinner(latestWinner);
        setRevealVisible(false);
        setPhase("rolling");

        if (revealTimer.current) clearTimeout(revealTimer.current);
      } else {
        prevWinnerCount.current = newCount;
      }

      if (curData.giveaway?.status === "active" && phase === "idle") {
        setPhase("active");
      }
      if (!curData.giveaway && phase !== "rolling" && phase !== "reveal") {
        setPhase("idle");
      }
    } catch { /* silent */ }
  }, [phase]);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 2500);
    return () => clearInterval(id);
  }, [fetchState]);

  // When giveaway is active but not rolling/revealing, stay on "active"
  useEffect(() => {
    if (phase === "idle" && giveaway?.status === "active") setPhase("active");
    if (phase === "active" && !giveaway) setPhase("idle");
  }, [giveaway]);

  const handleRollDone = useCallback(() => {
    setPhase("reveal");
    setTimeout(() => setRevealVisible(true), 120);
    // After 12 s, go back to active/idle
    revealTimer.current = setTimeout(() => {
      setRevealVisible(false);
      setTimeout(() => {
        setPhase(giveaway?.status === "active" ? "active" : "idle");
        setWinner(null);
        setPendingEntry(null);
      }, 400);
    }, 12000);
  }, [giveaway]);

  const entryCount = entries.length;

  // Target: 448 × 115 px
  // 7 slot items × 64 px = 448 px wide (no horizontal padding on reel)
  const CARD_W    = VISIBLE * ITEM_W; // 448
  const HEADER_H  = 30;
  const CONTENT_H = 85; // 115 - 30 = 85

  const headerBase: React.CSSProperties = {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 12px", height: HEADER_H,
    borderBottom: `1px solid ${C.border}`, flexShrink: 0,
  };

  const cardBase: React.CSSProperties = {
    width: CARD_W, borderRadius: 10, overflow: "hidden",
    display: "flex", flexDirection: "column",
    boxShadow: "0 6px 24px rgba(0,0,0,0.8)",
  };

  return (
    <div style={{ fontFamily: "'Inter','Segoe UI',system-ui,sans-serif" }}>
      <style>{STYLE}</style>

      {phase === "idle" ? (
        /* ── Idle ── */
        <div style={{ ...cardBase, background: C.bg, border: `1px solid ${C.border}` }}>
          <div style={{ ...headerBase, background: C.surface }}>
            <span style={{ color: C.white, fontWeight: 800, fontSize: 12 }}>🎁 Giveaway</span>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(255,255,255,0.18)" }} />
          </div>
          <div style={{ height: CONTENT_H, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: C.muted, fontSize: 11, fontWeight: 600 }}>No giveaway active</span>
          </div>
        </div>

      ) : phase === "active" ? (
        /* ── Active: header with keyword + count, scrolling reel below ── */
        <div style={{ ...cardBase, background: C.bg, border: `1px solid ${C.border}` }}>
          <div style={{ ...headerBase, background: C.surface }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: C.white, fontWeight: 800, fontSize: 12 }}>🎁 Giveaway</span>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <span style={{ color: C.muted, fontSize: 9, fontWeight: 600 }}>keyword:</span>
                <span style={{
                  color: C.white, fontSize: 12, fontWeight: 900, fontFamily: "monospace",
                  background: C.primaryDim, border: `1px solid ${C.primary}55`,
                  borderRadius: 5, padding: "1px 7px",
                }}>
                  {giveaway?.keyword ?? "—"}
                </span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: C.muted, fontSize: 10, fontWeight: 600 }}>
                <span style={{ color: C.white, fontWeight: 800 }}>{entryCount}</span>{" "}entered
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: C.green, animation: "gw-pulse 1.6s ease-in-out infinite" }} />
                <span style={{ color: C.green, fontSize: 9, fontWeight: 700 }}>LIVE</span>
              </div>
            </div>
          </div>
          <div style={{ height: CONTENT_H, display: "flex", alignItems: "center" }}>
            <ScrollingReel entries={entries} />
          </div>
        </div>

      ) : phase === "rolling" ? (
        /* ── Rolling ── */
        <div style={{ ...cardBase, background: C.bg, border: `1px solid ${C.primary}66`, boxShadow: `0 6px 28px rgba(124,58,237,0.5)` }}>
          <div style={{ ...headerBase, background: C.surface }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: C.white, fontWeight: 800, fontSize: 12 }}>🎁 Giveaway</span>
              <span style={{
                color: C.white, fontSize: 11, fontWeight: 900, fontFamily: "monospace",
                background: C.primaryDim, border: `1px solid ${C.primary}55`,
                borderRadius: 5, padding: "1px 7px",
              }}>
                {giveaway?.keyword ?? "—"}
              </span>
            </div>
            <span style={{ color: "#a78bfa", fontSize: 10, fontWeight: 700, animation: "gw-pulse 0.8s ease-in-out infinite" }}>
              ● Picking winner… ({rollEntries.length})
            </span>
          </div>
          <div style={{ height: CONTENT_H, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <SlotReel
              entries={rollEntries}
              winner={pendingEntry}
              rolling={true}
              duration={4000}
              onDone={handleRollDone}
            />
          </div>
        </div>

      ) : (
        /* ── Winner reveal ── */
        <div style={{
          ...cardBase,
          background: C.bg, border: `1px solid rgba(250,204,21,0.4)`,
          boxShadow: "0 0 28px 6px rgba(250,204,21,0.22)",
          animation: revealVisible ? "gw-glow 2.2s ease-in-out infinite" : "none",
          opacity: revealVisible ? 1 : 0, transition: "opacity 0.4s ease",
        }}>
          <div style={{ ...headerBase, background: "rgba(250,204,21,0.08)", borderBottom: `1px solid rgba(250,204,21,0.2)` }}>
            <span style={{ color: C.gold, fontWeight: 800, fontSize: 12 }}>🏆 Winner!</span>
            <span style={{ color: C.muted, fontSize: 10, fontWeight: 600 }}>
              {giveaway?.keyword ?? winner?.keyword ?? ""}
            </span>
          </div>
          <div style={{
            height: CONTENT_H, padding: "0 14px",
            display: "flex", alignItems: "center", gap: 14,
            animation: revealVisible ? "gw-in 0.45s cubic-bezier(.22,.68,0,1.2) both" : "none",
          }}>
            {winner && <Avatar username={winner.username} profilePic={winner.profilePic} size={52} />}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: "rgba(250,204,21,0.6)", fontSize: 8, fontWeight: 700,
                textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 3 }}>
                Congratulations
              </div>
              <div style={{
                color: C.gold, fontSize: 22, fontWeight: 900, lineHeight: 1.1,
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                animation: "gw-badge 2s ease-in-out infinite",
              }}>
                {winner?.username ?? "—"}
              </div>
              {winner?.stakeUsername && (
                <div style={{
                  display: "inline-flex", alignItems: "center", gap: 4, marginTop: 4,
                  background: "rgba(83,252,24,0.12)", border: "1px solid rgba(83,252,24,0.3)",
                  borderRadius: 5, padding: "1px 6px",
                }}>
                  <span style={{ fontSize: 9, color: "rgba(83,252,24,0.6)", fontWeight: 700 }}>stake</span>
                  <span style={{ fontSize: 10, color: "#53FC18", fontWeight: 800, fontFamily: "monospace" }}>
                    {winner.stakeUsername}
                  </span>
                </div>
              )}
            </div>
            <div style={{ fontSize: 32, flexShrink: 0 }}>🎉</div>
          </div>
        </div>
      )}
    </div>
  );
}
