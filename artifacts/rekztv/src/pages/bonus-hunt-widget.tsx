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

const BONUS_LABEL: Record<string, string> = {
  normal: "Normal",
  super: "Super",
  five_scatter: "🔥",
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

  const opened = entries.filter((e) => e.winAmount !== null);
  const pending = entries.filter((e) => e.winAmount === null);
  const totalWon = opened.reduce((s, e) => s + (e.winAmount ?? 0), 0);

  const runAvg = opened.length > 0
    ? opened.reduce((s, e) => s + (e.winAmount ?? 0) / e.baseBet, 0) / opened.length
    : 0;

  const sumAllBets = entries.reduce((s, e) => s + e.baseBet, 0);
  const reqAvg = hunt && sumAllBets > 0 && totalWon < hunt.totalCost ? hunt.totalCost / sumAllBets : 0;

  const biggestWin = opened.length > 0
    ? opened.reduce((best, e) => (e.winAmount ?? 0) > (best.winAmount ?? 0) ? e : best)
    : null;

  const luckyWin = opened.length > 0
    ? opened.reduce((best, e) => (e.winAmount ?? 0) / e.baseBet > (best.winAmount ?? 0) / best.baseBet ? e : best)
    : null;

  const isActive = hunt && (hunt.status === "opening" || hunt.status === "completed" || hunt.status === "collecting");
  const currentId = pending[0]?.id ?? null;

  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrollRef.current || !activeRowRef.current) return;
    const container = scrollRef.current;
    const row = activeRowRef.current;
    container.scrollTop = row.offsetTop - container.offsetTop;
  }, [currentId]);

  return (
    <div
      style={{
        fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
        background: "transparent",
        width: "660px",
      }}
    >
      <style>{`.bh-scroll::-webkit-scrollbar{display:none}`}</style>
      {isActive && hunt ? (
        <div style={{
          background: "rgba(8, 8, 14, 0.92)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "8px",
          overflow: "hidden",
          backdropFilter: "blur(12px)",
        }}>

          {/* ── Header ── */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "9px 14px",
            background: "rgba(255,255,255,0.04)",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
          }}>
            <span style={{ color: "#fff", fontWeight: 700, fontSize: 14, letterSpacing: "0.02em" }}>
              Bonus Hunt
            </span>
            <span style={{ color: "rgba(255,255,255,0.4)", fontWeight: 600, fontSize: 13 }}>
              #{hunt.id}
            </span>
          </div>

          {/* ── Stats grid ── */}
          <div style={{ padding: "10px 14px 6px" }}>

            {/* Row 1: Start / Winnings */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 0", marginBottom: 4 }}>
              <StatRow label="Start:" value={`$${fmt(hunt.totalCost)}`} />
              <StatRow label="Winnings:" value={`$${fmt(totalWon)}`} valueColor={totalWon >= hunt.totalCost ? "#53FC18" : "#fff"} />
            </div>

            {/* Row 2: Total Bonuses / Remaining */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 0", marginBottom: 4 }}>
              <StatRow label="Total Bonuses:" value={String(entries.length)} />
              <StatRow label="Remaining Bonuses:" value={String(pending.length)} />
            </div>

            {/* Row 3: Run Average / Req Average */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 0", marginBottom: 4 }}>
              <StatRow label="Run Average:" value={fmtX(runAvg)} valueColor={runAvg >= reqAvg ? "#53FC18" : "#fff"} />
              <StatRow label="Req Average:" value={fmtX(reqAvg)} />
            </div>

            {/* Row 4: Biggest Win / Lucky Win */}
            <div style={{
              display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2px 0",
              borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 8, marginTop: 4,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, fontWeight: 600 }}>Biggest Win:</span>
                <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 11 }}>
                  {biggestWin ? biggestWin.slotName : "–"}
                </span>
                <span style={{ color: biggestWin ? "#fff" : "rgba(255,255,255,0.2)", fontSize: 11, fontWeight: 700, marginLeft: 2 }}>
                  {biggestWin ? `$${fmt(biggestWin.winAmount ?? 0)}` : "0.00"}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, fontWeight: 600 }}>Lucky Win:</span>
                <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 11 }}>
                  {luckyWin ? luckyWin.slotName : "–"}
                </span>
                <span style={{ color: luckyWin ? "#53FC18" : "rgba(255,255,255,0.2)", fontSize: 11, fontWeight: 700, marginLeft: 2 }}>
                  {luckyWin ? fmtX((luckyWin.winAmount ?? 0) / luckyWin.baseBet) : "0.00x"}
                </span>
              </div>
            </div>
          </div>

          {/* ── Entry table ── */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>

            {/* Table header */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "36px 1fr 110px 90px",
              padding: "5px 14px",
              background: "rgba(255,255,255,0.03)",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
            }}>
              {["#", "Game", "Bet Size", "Payout"].map((h, i) => (
                <span key={h} style={{
                  color: "rgba(255,255,255,0.3)",
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  textAlign: i >= 2 ? "right" : "left",
                }}>{h}</span>
              ))}
            </div>

            {/* Rows */}
            <div ref={scrollRef} className="bh-scroll" style={{ maxHeight: 180, overflowY: "auto", scrollbarWidth: "none" }}>
              {entries.map((e, i) => {
                const multi = e.winAmount !== null ? e.winAmount / e.baseBet : null;
                const isCurrent = hunt.status === "opening" && e.winAmount === null && pending[0]?.id === e.id;
                return (
                  <div key={e.id} ref={isCurrent ? activeRowRef : null} style={{
                    display: "grid",
                    gridTemplateColumns: "36px 1fr 110px 90px",
                    padding: "6px 14px",
                    background: isCurrent
                      ? "rgba(83,252,24,0.06)"
                      : i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                    borderLeft: isCurrent ? "2px solid #53FC18" : "2px solid transparent",
                    alignItems: "center",
                  }}>
                    <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 11, fontWeight: 600 }}>
                      #{e.position + 1}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                      <span style={{
                        color: e.winAmount !== null ? "#fff" : "rgba(255,255,255,0.55)",
                        fontSize: 12,
                        fontWeight: 600,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}>
                        {e.slotName}
                      </span>
                      {e.bonusType !== "normal" && (
                        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", flexShrink: 0 }}>
                          {BONUS_LABEL[e.bonusType]}
                        </span>
                      )}
                    </div>
                    <span style={{
                      color: "rgba(255,255,255,0.5)",
                      fontSize: 11,
                      fontWeight: 500,
                      textAlign: "right",
                    }}>
                      ${fmt(e.baseBet)}
                    </span>
                    <span style={{
                      color: e.winAmount !== null
                        ? (multi! >= 100 ? "#53FC18" : "rgba(255,255,255,0.8)")
                        : "rgba(255,255,255,0.2)",
                      fontSize: 11,
                      fontWeight: 700,
                      textAlign: "right",
                      tabularNums: true,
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
        /* idle pill */
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          padding: "8px 16px",
          background: "rgba(8,8,14,0.85)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 8,
        }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "rgba(255,255,255,0.2)" }} />
          <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: 600 }}>
            No bonus hunt active
          </span>
        </div>
      )}
    </div>
  );
}

function StatRow({
  label, value, valueColor = "#fff",
}: {
  label: string; value: string; valueColor?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "1.5px 0" }}>
      <span style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, fontWeight: 600, whiteSpace: "nowrap" }}>
        {label}
      </span>
      <span style={{ color: valueColor, fontSize: 11, fontWeight: 700, tabularNums: true } as React.CSSProperties}>
        {value}
      </span>
    </div>
  );
}
