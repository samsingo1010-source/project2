import { useState, useEffect } from "react";
import { useListPreviousLeaderboard } from "@workspace/api-client-react";
import { Trophy, Crown, Medal, History, ArrowLeft, Users, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

// ── Stake brand palette (matches leaderboard.tsx) ────────────────────────────
const G = {
  bg:       "#0F212E",
  panel:    "#182B3A",
  border:   "rgba(20,117,225,0.15)",
  borderHi: "rgba(20,117,225,0.40)",
  mint:     "#1475E1",
  mintGlow: "rgba(20,117,225,0.18)",
  mintFaint:"rgba(20,117,225,0.07)",
  text:     "#E8EDF5",
  muted:    "#7C93A8",
};

const fmt = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

const MEDAL: Record<number, string> = { 1: G.mint, 2: "rgba(20,117,225,0.65)", 3: G.mint };
const MEDAL_GLOW: Record<number, string> = { 1: G.mintGlow, 2: "rgba(20,117,225,0.11)", 3: G.mintFaint };
const MEDAL_BORDER: Record<number, string> = { 1: G.borderHi, 2: "rgba(20,117,225,0.25)", 3: G.border };
const RANK_LABELS: Record<number, string> = { 1: "1st Place", 2: "2nd Place", 3: "3rd Place" };

function LaurelWreath({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} fill="none" stroke={color} strokeWidth="2.5">
      <path d="M 100,190 C 40,190 15,130 15,80 C 15,40 35,20 80,15" strokeLinecap="round" />
      <path d="M 100,190 C 160,190 185,130 185,80 C 185,40 165,20 120,15" strokeLinecap="round" />
      <path d="M 18,140 C 40,130 50,140 45,155 C 35,160 18,150 18,140 Z" fill={color} stroke="none" />
      <path d="M 15,100 C 40,90 50,100 45,115 C 35,120 15,110 15,100 Z" fill={color} stroke="none" />
      <path d="M 18,60 C 45,50 55,60 50,75 C 40,80 18,70 18,60 Z" fill={color} stroke="none" />
      <path d="M 30,25 C 60,15 70,25 60,40 C 50,45 30,35 30,25 Z" fill={color} stroke="none" />
      <path d="M 182,140 C 160,130 150,140 155,155 C 165,160 182,150 182,140 Z" fill={color} stroke="none" />
      <path d="M 185,100 C 160,90 150,100 155,115 C 165,120 185,110 185,100 Z" fill={color} stroke="none" />
      <path d="M 182,60 C 155,50 145,60 150,75 C 160,80 182,70 182,60 Z" fill={color} stroke="none" />
      <path d="M 170,25 C 140,15 130,25 140,40 C 150,45 170,35 170,25 Z" fill={color} stroke="none" />
    </svg>
  );
}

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
        background: "rgba(20,117,225,0.15)",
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

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Previous Results │ INVICTUS";
    return () => {
      document.title = prevTitle;
    };
  }, []);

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
              <span className="font-cinzel italic pr-1" style={{ color: G.mint, textShadow: `0 0 40px ${G.mint}80` }}>Results</span>
            </h1>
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mb-12">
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
                    {pos === 1 && (
                      <LaurelWreath color={MEDAL[pos]} className="absolute -inset-3 opacity-70 pointer-events-none" />
                    )}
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
              <span className="font-cinzel text-sm font-bold uppercase tracking-widest" style={{ color: G.muted }}>Rankings</span>
            </div>
            <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[420px]">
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
          </div>
        )}

      </div>
    </div>
  );
}
