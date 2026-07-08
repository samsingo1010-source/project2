import { useState } from "react";
import { useListPreviousLeaderboard } from "@workspace/api-client-react";
import { Trophy, Crown, Medal, History, ArrowLeft, Users, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

// ── Gamba brand palette (matches leaderboard.tsx) ────────────────────────────
const G = {
  bg:       "#0D1117",
  panel:    "#131722",
  border:   "rgba(75,222,150,0.15)",
  borderHi: "rgba(75,222,150,0.40)",
  mint:     "#4BDE96",
  mintGlow: "rgba(75,222,150,0.18)",
  mintFaint:"rgba(75,222,150,0.07)",
  text:     "#E8EDF5",
  muted:    "#6B7A99",
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

const MEDAL: Record<number, string> = { 1: G.mint, 2: "rgba(75,222,150,0.65)", 3: G.mint };
const MEDAL_GLOW: Record<number, string> = { 1: G.mintGlow, 2: "rgba(75,222,150,0.11)", 3: G.mintFaint };
const MEDAL_BORDER: Record<number, string> = { 1: G.borderHi, 2: "rgba(75,222,150,0.25)", 3: G.border };
const RANK_LABELS: Record<number, string> = { 1: "1st Place", 2: "2nd Place", 3: "3rd Place" };

function Avatar({ url, username, size = 48 }: { url?: string | null; username: string; size?: number }) {
  const [errored, setErrored] = useState(false);
  if (url && !errored) {
    return (
      <img
        src={url}
        alt={username}
        width={size}
        height={size}
        onError={() => setErrored(true)}
        style={{ width: size, height: size, objectFit: "cover", borderRadius: "50%" }}
      />
    );
  }
  const initials = username.slice(0, 2).toUpperCase();
  return (
    <div
      style={{
        width: size, height: size, borderRadius: "50%",
        background: "rgba(75,222,150,0.15)",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: size * 0.35, fontWeight: 700, color: G.mint,
      }}
    >
      {initials}
    </div>
  );
}

export default function PreviousResults() {
  const { data, isLoading, isError } = useListPreviousLeaderboard();

  const top3 = (data?.entries ?? []).filter((e) => e.rank <= 3).sort((a, b) => a.rank - b.rank);
  const rest = (data?.entries ?? []).filter((e) => e.rank > 3);
  const totalPrize = (data?.entries ?? []).reduce((s, e) => s + e.prize, 0);

  return (
    <div className="w-full pb-24">

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <div
        className="pt-14 pb-10 text-center"
        style={{ background: `linear-gradient(180deg, ${G.panel}cc 0%, transparent 100%)` }}
      >
        <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-5">

          <Link href="/leaderboard">
            <button
              className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
              style={{ color: G.muted }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = G.mint)}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = G.muted)}
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Leaderboard
            </button>
          </Link>

          <div>
            <h1
              className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none mb-2"
              style={{ color: G.text }}
            >
              Previous{" "}
              <span style={{ color: G.mint, textShadow: `0 0 40px ${G.mint}80` }}>Results</span>
            </h1>
            <div style={{ color: G.muted }}>
              {isLoading ? (
                <Skeleton className="h-5 w-64 mx-auto" />
              ) : data ? (
                data.month
              ) : null}
            </div>
          </div>

          {!isLoading && data && (
            <div className="flex flex-wrap justify-center gap-3">
              <div
                className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
                style={{ background: G.mintFaint, border: `1px solid ${G.border}` }}
              >
                <Trophy className="w-4 h-4" style={{ color: G.mint }} />
                <span style={{ color: G.muted }}>Total Prizes</span>
                <span className="font-bold" style={{ color: G.mint }}>{fmt(totalPrize)}</span>
              </div>
              <div
                className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
                style={{ background: G.panel, border: `1px solid ${G.border}` }}
              >
                <Users className="w-4 h-4" style={{ color: G.mint }} />
                <span style={{ color: G.muted }}>Winners</span>
                <span className="font-bold" style={{ color: G.text }}>{data.entries.length}</span>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ── CONTENT ─────────────────────────────────────────────────────────── */}
      <div className="container mx-auto px-4 md:px-6 mt-10">

        {/* Empty / error */}
        {(isError || (!isLoading && !data)) && (
          <div className="py-24 text-center">
            <div
              className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-6"
              style={{ background: G.mintFaint, border: `1px solid ${G.border}` }}
            >
              <History className="w-9 h-9" style={{ color: G.mint, opacity: 0.5 }} />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-tight mb-2" style={{ color: G.text }}>
              No Previous Results Yet
            </h2>
            <p className="text-sm max-w-sm mx-auto" style={{ color: G.muted }}>
              There's no previous competition data yet. Check back after the current month ends.
            </p>
            <Link href="/leaderboard">
              <button
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
                style={{ background: G.panel, border: `1px solid ${G.border}`, color: G.muted }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = G.borderHi; (e.currentTarget as HTMLButtonElement).style.color = G.text; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = G.border; (e.currentTarget as HTMLButtonElement).style.color = G.muted; }}
              >
                View Current Leaderboard
              </button>
            </Link>
          </div>
        )}

        {/* Podium skeleton */}
        {isLoading && (
          <div className="grid grid-cols-3 gap-4 max-w-3xl mx-auto mb-12">
            {[0, 1, 2].map((i) => <Skeleton key={i} className={`rounded-2xl ${i === 1 ? "h-56" : "h-44"}`} />)}
          </div>
        )}

        {/* Podium */}
        {!isLoading && top3.length === 3 && (
          <div className="flex flex-col md:grid md:grid-cols-3 gap-4 mb-10 md:items-end max-w-4xl mx-auto">
            {[top3[1], top3[0], top3[2]].map((entry) => {
              const pos = entry.rank as 1 | 2 | 3;
              const Icon = pos === 1 ? Trophy : Medal;
              const mobileOrder = pos === 1 ? "order-1" : pos === 2 ? "order-2" : "order-3";
              const desktopOrder = pos === 2 ? "md:order-1" : pos === 1 ? "md:order-2" : "md:order-3";
              return (
                <div key={entry.rank} className={`relative pt-6 ${mobileOrder} ${desktopOrder}`}>
                  {/* Medal icon */}
                  <div
                    className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-16 h-16 rounded-full"
                    style={{ background: G.panel, border: `1px solid ${MEDAL_BORDER[pos]}`, boxShadow: `0 0 20px ${MEDAL_GLOW[pos]}` }}
                  >
                    <Icon
                      className={pos === 1 ? "w-9 h-9" : "w-8 h-8"}
                      style={{ color: MEDAL[pos], filter: `drop-shadow(0 0 8px ${MEDAL[pos]}aa)` }}
                    />
                  </div>

                  <div
                    className={`flex flex-col items-center justify-center text-center rounded-2xl ${pos === 1 ? "pt-14" : "pt-10"} pb-6 px-5 relative overflow-hidden min-h-[190px]`}
                    style={{
                      background: `linear-gradient(180deg, ${MEDAL_GLOW[pos]} 0%, ${G.panel} 100%)`,
                      border: `1px solid ${MEDAL_BORDER[pos]}`,
                      boxShadow: `0 0 28px ${MEDAL_GLOW[pos]}`,
                    }}
                  >
                    {/* Top bar */}
                    <div className="h-0.5 w-full absolute top-0 left-0" style={{ background: MEDAL[pos] }} />

                    <div
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3"
                      style={{ background: MEDAL_GLOW[pos], border: `1px solid ${MEDAL_BORDER[pos]}`, color: MEDAL[pos] }}
                    >
                      {pos === 1 && <Crown className="w-3 h-3" />}
                      {RANK_LABELS[pos]}
                    </div>

                    <div className="mb-2" style={{ border: `2px solid ${MEDAL_BORDER[pos]}`, borderRadius: "50%" }}>
                      <Avatar url={entry.avatarUrl} username={entry.username} size={pos === 1 ? 56 : 48} />
                    </div>

                    <div className="text-lg font-black mb-1" style={{ color: G.text }}>{entry.username}</div>
                    <div className="text-xs mb-3" style={{ color: G.muted }}>{fmt(entry.wagered)} wagered</div>
                    <div className="text-3xl font-black" style={{ color: MEDAL[pos] }}>{fmt(entry.prize)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table skeleton */}
        {isLoading && (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
          </div>
        )}

        {/* Rest table */}
        {!isLoading && rest.length > 0 && (
          <div
            className="rounded-2xl overflow-hidden"
            style={{ background: G.panel, border: `1px solid ${G.border}` }}
          >
            <div className="px-6 py-4 flex items-center gap-2" style={{ borderBottom: `1px solid ${G.border}` }}>
              <Zap className="w-4 h-4" style={{ color: G.mint }} />
              <span className="text-sm font-bold uppercase tracking-widest" style={{ color: G.muted }}>Rankings</span>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr style={{ borderBottom: `1px solid ${G.border}` }}>
                  {["Rank", "Player", "Wagered", "Prize"].map((h, i) => (
                    <th
                      key={h}
                      className="py-3 px-6 text-xs font-semibold uppercase tracking-widest"
                      style={{
                        color: i === 3 ? G.mint : G.muted,
                        textAlign: i === 0 ? "center" : i >= 2 ? "right" : "left",
                        width: i === 0 ? "80px" : undefined,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rest.map((entry) => (
                  <tr
                    key={entry.rank}
                    className="transition-colors"
                    style={{ borderBottom: `1px solid rgba(255,255,255,0.03)` }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = G.mintFaint)}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <td className="py-4 px-6 text-center">
                      <span className="text-base font-black tabular-nums" style={{ color: G.muted }}>
                        {String(entry.rank).padStart(2, "0")}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <Avatar url={entry.avatarUrl} username={entry.username} size={32} />
                        <span className="font-bold" style={{ color: G.text }}>{entry.username}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right tabular-nums">
                      <span className="text-sm" style={{ color: G.muted }}>{fmt(entry.wagered)}</span>
                    </td>
                    <td className="py-4 px-6 text-right tabular-nums">
                      <span
                        className="text-sm font-bold"
                        style={{ color: entry.prize > 0 ? G.mint : G.muted + "66" }}
                      >
                        {entry.prize > 0 ? fmt(entry.prize) : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
