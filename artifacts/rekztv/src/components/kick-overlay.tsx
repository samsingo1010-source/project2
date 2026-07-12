import { useGetKickStatus } from "@workspace/api-client-react";
import { SiKick } from "react-icons/si";
import { Users } from "lucide-react";

export default function KickOverlay() {
  const { data } = useGetKickStatus({
    query: { refetchInterval: 60_000, staleTime: 55_000 },
  });

  const fmtViewers = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

  if (!data) return null;

  if (!data.isLive) {
    return (
      <a
        href="https://kick.com/invictusleon"
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-4 right-4 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-muted-foreground border border-white/10 bg-background/80 backdrop-blur-sm hover:border-white/20 hover:text-foreground transition-all"
      >
        <SiKick className="w-3.5 h-3.5" />
        Offline
      </a>
    );
  }

  return (
    <a
      href="https://kick.com/invictusleon"
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-4 right-4 z-50 rounded-xl overflow-hidden border border-[#53FC18]/30 shadow-[0_0_20px_rgba(83,252,24,0.15)] hover:shadow-[0_0_28px_rgba(83,252,24,0.25)] hover:border-[#53FC18]/50 transition-all group w-56"
    >
      {/* Thumbnail */}
      {data.thumbnail ? (
        <div className="relative">
          <img
            src={data.thumbnail}
            alt="Live stream"
            className="w-full aspect-video object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        </div>
      ) : (
        <div className="w-full aspect-video bg-[#0d1117] flex items-center justify-center">
          <SiKick className="w-10 h-10 text-[#53FC18]/40" />
        </div>
      )}

      {/* Info bar */}
      <div className="bg-background/95 backdrop-blur-sm px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="relative flex-shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </div>
          <span className="text-xs font-bold text-[#53FC18] uppercase tracking-wider">Live</span>
          {data.title && (
            <span className="text-xs text-muted-foreground truncate">{data.title}</span>
          )}
        </div>
        {typeof data.viewerCount === "number" && data.viewerCount > 0 && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
            <Users className="w-3 h-3" />
            {fmtViewers(data.viewerCount)}
          </div>
        )}
      </div>
    </a>
  );
}
