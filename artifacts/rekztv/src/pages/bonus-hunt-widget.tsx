import { useState, useEffect, useCallback, useRef } from "react";

interface BonusHunt { id: number; totalCost: number; status: string }
interface BonusHuntEntry {
  id: number; slotName: string; baseBet: number;
  bonusType: string; winAmount: number | null; position: number;
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtX(n: number) {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "x";
}

const BONUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
  normal:       { label: "Normal",  color: "#60a5fa", bg: "rgba(96,165,250,0.18)" },
  super:        { label: "Super",   color: "#c084fc", bg: "rgba(192,132,252,0.18)" },
  five_scatter: { label: "🔥",     color: "#fbbf24", bg: "rgba(251,191,36,0.18)"  },
};

export default function BonusHuntWidget() {
  const [hunt, setHunt] = useState<BonusHunt | null>(null);
  const [entries, setEntries] = useState<BonusHuntEntry[]>([]);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/bonus-hunt/current");
      if (!res.ok) return;
      const data = await res.json() as { hunt: BonusHunt | null; entries: BonusHuntEntry[] };
      setHunt(data.hunt);
      setEntries(data.entries);
    } catch {}
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 2500);
    return () => clearInterval(id);
  }, [fetchState]);

  const opened  = entries.filter((e) => e.winAmount !== null);
  const pending = entries.filter((e) => e.winAmount === null);
  const totalWon = opened.reduce((s, e) => s + (e.winAmount ?? 0), 0);

  const runAvg = opened.length > 0
    ? opened.reduce((s, e) => s + (e.winAmount ?? 0) / e.baseBet, 0) / opened.length
    : 0;

  const sumAllBets = entries.reduce((s, e) => s + e.baseBet, 0);
  const reqAvg = hunt && sumAllBets > 0 && totalWon < hunt.totalCost
    ? hunt.totalCost / sumAllBets
    : 0;

  const biggestWin = opened.length > 0
    ? opened.reduce((best, e) => (e.winAmount ?? 0) > (best.winAmount ?? 0) ? e : best)
    : null;
  const luckyWin = opened.length > 0
    ? opened.reduce((best, e) => (e.winAmount ?? 0) / e.baseBet > (best.winAmount ?? 0) / best.baseBet ? e : best)
    : null;

  const isActive = hunt != null;
  const currentId = pending[0]?.id ?? null;
  const scrollRef   = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrollRef.current || !activeRowRef.current) return;
    const c = scrollRef.current;
    const r = activeRowRef.current;
    c.scrollTop = r.offsetTop - c.offsetTop;
  }, [currentId]);

  const GREEN  = "#53FC18";
  const LABEL  = "rgba(255,255,255,0.5)";
  const MUTED  = "rgba(255,255,255,0.3)";
  const DIMMED = "rgba(255,255,255,0.18)";

  return (
    <div style={{ fontFamily: "'Inter','Segoe UI',system-ui,sans-serif", background: "transparent", width: "680px" }}>
      <style>{`.bh-scroll::-webkit-scrollbar{display:none}`}</style>

      {isActive && hunt ? (
        <div style={{
          background: "rgba(6,6,10,0.96)",
          border: "1px solid rgba(255,255,255,0.14)",
          borderRadius: 10,
          overflow: "hidden",
          boxShadow: "0 8px 32px rgba(0,0,0,0.7)",
        }}>

          {/* ── Header ── */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 16px",
            background: "rgba(255,255,255,0.05)",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
          }}>
            <span style={{ color: "#fff", fontWeight: 800, fontSize: 15, letterSpacing: "0.01em" }}>
              Bonus Hunt
            </span>
            <span style={{ color: MUTED, fontWeight: 700, fontSize: 13 }}>#{hunt.id}</span>
          </div>

          {/* ── Stats ── */}
          <div style={{ padding: "12px 16px 8px" }}>

            <Row>
              <Stat label="Start:"            value={`$${fmt(hunt.totalCost)}`} />
              <Stat label="Winnings:"         value={`$${fmt(totalWon)}`}
                valueColor={totalWon >= hunt.totalCost ? GREEN : "#fff"} />
            </Row>
            <Row>
              <Stat label="Total Bonuses:"    value={String(entries.length)} />
              <Stat label="Remaining Bonuses:" value={String(pending.length)} />
            </Row>
            <Row>
              <Stat label="Run Average:"      value={fmtX(runAvg)}
                valueColor={runAvg > 0 && runAvg >= reqAvg ? GREEN : "#fff"} />
              <Stat label="Req Average:"      value={fmtX(reqAvg)} />
            </Row>

            {/* Biggest / Lucky */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr",
              borderTop: "1px solid rgba(255,255,255,0.08)",
              paddingTop: 9, marginTop: 6, gap: "4px 0",
            }}>
              <WinRow label="Biggest Win:" name={biggestWin?.slotName}
                value={biggestWin ? `$${fmt(biggestWin.winAmount ?? 0)}` : "–"}
                valueColor="#fff" />
              <WinRow label="Lucky Win:" name={luckyWin?.slotName}
                value={luckyWin ? fmtX((luckyWin.winAmount ?? 0) / luckyWin.baseBet) : "–"}
                valueColor={luckyWin ? GREEN : DIMMED} />
            </div>
          </div>

          {/* ── Table ── */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.09)" }}>

            {/* Head */}
            <div style={{
              display: "grid", gridTemplateColumns: "38px 1fr 110px 100px",
              padding: "5px 16px",
              background: "rgba(255,255,255,0.04)",
              borderBottom: "1px solid rgba(255,255,255,0.07)",
            }}>
              {(["#","Game","Bet Size","Payout"] as const).map((h, i) => (
                <span key={h} style={{
                  color: MUTED, fontSize: 11, fontWeight: 700,
                  textTransform: "uppercase", letterSpacing: "0.07em",
                  textAlign: i >= 2 ? "right" : "left",
                }}>{h}</span>
              ))}
            </div>

            {/* Body */}
            <div ref={scrollRef} className="bh-scroll"
              style={{ maxHeight: 196, overflowY: "auto", scrollbarWidth: "none" }}>
              {entries.map((e, i) => {
                const multi = e.winAmount !== null ? e.winAmount / e.baseBet : null;
                const isCurrent = hunt.status === "opening" && e.winAmount === null && pending[0]?.id === e.id;
                const bs = BONUS_STYLE[e.bonusType] ?? BONUS_STYLE.normal;
                return (
                  <div key={e.id} ref={isCurrent ? activeRowRef : null} style={{
                    display: "grid",
                    gridTemplateColumns: "38px 1fr 110px 100px",
                    padding: "7px 16px",
                    background: isCurrent
                      ? "rgba(83,252,24,0.07)"
                      : i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                    borderLeft: isCurrent ? "3px solid #53FC18" : "3px solid transparent",
                    alignItems: "center",
                  }}>
                    {/* # */}
                    <span style={{ color: MUTED, fontSize: 12, fontWeight: 700 }}>
                      #{e.position + 1}
                    </span>

                    {/* Game + badge */}
                    <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                      <span style={{
                        color: e.winAmount !== null ? "#fff" : "rgba(255,255,255,0.6)",
                        fontSize: 13, fontWeight: 600,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {e.slotName}
                      </span>
                      {e.bonusType !== "normal" && (
                        <span style={{
                          fontSize: 10, fontWeight: 700, flexShrink: 0,
                          color: bs.color,
                          background: bs.bg,
                          borderRadius: 4,
                          padding: "1px 5px",
                        }}>
                          {bs.label}
                        </span>
                      )}
                    </div>

                    {/* Bet */}
                    <span style={{
                      color: "rgba(255,255,255,0.55)", fontSize: 12,
                      fontWeight: 600, textAlign: "right",
                    }}>
                      ${fmt(e.baseBet)}
                    </span>

                    {/* Payout */}
                    <span style={{
                      color: e.winAmount !== null
                        ? (multi! >= 100 ? GREEN : "#fff")
                        : DIMMED,
                      fontSize: 12, fontWeight: 700, textAlign: "right",
                    } as React.CSSProperties}>
                      {e.winAmount !== null ? `$${fmt(e.winAmount)}` : "—"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          padding: "10px 18px",
          background: "rgba(6,6,10,0.92)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 10,
        }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: DIMMED }} />
          <span style={{ color: LABEL, fontSize: 14, fontWeight: 600 }}>No bonus hunt active</span>
        </div>
      )}
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", marginBottom: 5 }}>
      {children}
    </div>
  );
}

function Stat({ label, value, valueColor = "#fff" }: { label: string; value: string; valueColor?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>
        {label}
      </span>
      <span style={{ color: valueColor, fontSize: 13, fontWeight: 800 } as React.CSSProperties}>
        {value}
      </span>
    </div>
  );
}

function WinRow({ label, name, value, valueColor }: {
  label: string; name?: string; value: string; valueColor: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "nowrap", overflow: "hidden" }}>
      <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>
        {label}
      </span>
      {name && (
        <span style={{
          color: "rgba(255,255,255,0.3)", fontSize: 11,
          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 120,
        }}>
          {name}
        </span>
      )}
      <span style={{ color: valueColor, fontSize: 12, fontWeight: 800, whiteSpace: "nowrap" }}>
        {value}
      </span>
    </div>
  );
}
