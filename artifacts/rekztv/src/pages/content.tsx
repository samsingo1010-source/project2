import { useState, useEffect } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { SiX, SiKick, SiInstagram, SiDiscord } from "react-icons/si";
import { Skeleton } from "@/components/ui/skeleton";

const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
const INSTAGRAM_URL = "https://www.instagram.com/ljubicicleonn/";

const SOCIAL_LINKS = [
  { id: "discord", label: "Discord", handle: "Join the community", url: "https://discord.gg/8KYsppsNmn", icon: SiDiscord, color: "#5865F2" },
  { id: "kick", label: "Kick", handle: "@invictusleon", url: "https://kick.com/invictusleon", icon: SiKick, color: "#53FC18" },
  { id: "x", label: "X", handle: "@ljubicicleon", url: "https://x.com/ljubicicleon", icon: SiX, color: "#FFFFFF" },
  { id: "instagram", label: "Instagram", handle: "@ljubicicleonn", url: INSTAGRAM_URL, icon: SiInstagram, color: "#E1306C" },
] as const;

interface KickClip {
  thumbnailUrl: string;
  clipUrl: string;
  title: string;
  category: string;
  timeAgo: string;
  views: number;
}

interface Tweet {
  id: string;
  text: string;
  images: string[];
  pubDate: string;
  twitterUrl: string;
}

interface Feed {
  kickPopular: KickClip[];
  kickRecent: KickClip[];
  tweets: Tweet[];
  cachedAt: string;
}

type Tab = "instagram" | "kick" | "x";

const TAB_CONFIG: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "kick", label: "Kick Clips", icon: SiKick },
  { id: "instagram", label: "Instagram", icon: SiInstagram },
  { id: "x", label: "X Posts", icon: SiX },
];

function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function fmtViews(n: number | string | null) {
  if (n == null) return null;
  const num = typeof n === "string" ? parseInt(n) : n;
  if (isNaN(num)) return null;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

function KickCard({ c }: { c: KickClip }) {
  return (
    <a
      href={c.clipUrl}
      target="_blank"
      rel="noreferrer"
      className="group block rounded-xl overflow-hidden border border-white/5 hover:border-[#53FC18]/30 transition-all hover:shadow-lg hover:shadow-[#53FC18]/5"
      style={{ background: "#0D1117" }}
    >
      <div className="relative aspect-video overflow-hidden bg-black/40">
        <img
          src={c.thumbnailUrl}
          alt={`${c.category} clip`}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-[#53FC18]/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xl">
            <SiKick className="w-5 h-5 text-black" />
          </div>
        </div>
        <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-xs font-medium bg-black/70 text-white">
          {fmtViews(c.views)} views
        </div>
      </div>
      <div className="p-3">
        {c.title && (
          <p className="text-sm font-semibold text-foreground line-clamp-1 leading-snug mb-1.5 group-hover:text-[#53FC18] transition-colors">
            {c.title}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: "rgba(83,252,24,0.1)", color: "#53FC18" }}>
            {c.category}
          </span>
          <span className="text-xs text-muted-foreground">{c.timeAgo} ago</span>
        </div>
      </div>
    </a>
  );
}

function TweetCard({ t }: { t: Tweet }) {
  const date = new Date(t.pubDate);
  const formatted = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <a
      href={t.twitterUrl}
      target="_blank"
      rel="noreferrer"
      className="group block rounded-xl border border-white/5 hover:border-white/15 transition-all p-4 hover:shadow-lg hover:shadow-white/3"
      style={{ background: "#0D1117" }}
    >
      {/* Author row */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <SiX className="w-3.5 h-3.5 text-foreground" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground leading-tight">INVICTUS</p>
          <p className="text-xs text-muted-foreground">@ljubicicleon</p>
        </div>
        <ExternalLink className="w-3.5 h-3.5 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
      </div>

      {/* Tweet text */}
      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap break-words mb-3">
        {t.text}
      </p>

      {/* Images */}
      {t.images.length > 0 && (
        <div className={`grid gap-1.5 mb-3 ${t.images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
          {t.images.slice(0, 4).map((src, i) => (
            <img
              key={i}
              src={src}
              alt=""
              className="w-full rounded-lg object-cover"
              style={{ maxHeight: t.images.length === 1 ? 300 : 160 }}
            />
          ))}
        </div>
      )}

      {/* Date */}
      <p className="text-xs text-muted-foreground mt-1">
        {time} · {formatted}
      </p>
    </a>
  );
}

export default function ContentPage() {
  const [tab, setTab] = useState<Tab>("kick");
  const [feed, setFeed] = useState<Feed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function loadFeed() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`${BASE}/api/content/feed`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setFeed(await res.json());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadFeed(); }, []);

  const GridSkeleton = () => (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-xl overflow-hidden">
          <Skeleton className="aspect-video w-full" />
          <div className="p-3 space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );

  const TweetSkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-white/5 p-4" style={{ background: "#0D1117" }}>
          <div className="flex items-center gap-2.5 mb-3">
            <Skeleton className="w-9 h-9 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3.5 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="w-full pb-24">
      {/* Header */}
      <div className="pt-12 pb-8 text-center">
        <div className="container mx-auto px-4 md:px-6 flex flex-col items-center gap-4">
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tighter">
            <span className="text-foreground">Latest </span>
            <span className="font-cinzel italic gold-gradient-text pr-1 pb-1">Socials</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-sm">
            Clips, videos, and posts from INVICTUS across all platforms
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6">
        {/* Social links */}
        <div className="mb-14 pb-10 border-b border-white/5">
          <h2 className="text-center text-base font-bold text-foreground mb-1">Follow Us Everywhere</h2>
          <p className="text-center text-sm text-muted-foreground mb-6">Every platform INVICTUS posts on, in one place</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {SOCIAL_LINKS.map(({ id, label, handle, url, icon: Icon, color }) => (
              <a
                key={id}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col items-center gap-3 rounded-xl border border-white/5 hover:border-white/15 transition-all py-6 px-4 text-center"
                style={{ background: "#0D1117" }}
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center border border-white/10 group-hover:scale-105 transition-transform"
                  style={{ background: `${color}1A` }}
                >
                  <Icon className="w-5 h-5" style={{ color }} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{handle}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="mb-5">
          <h2 className="text-center text-base font-bold text-foreground mb-1">Content</h2>
          <p className="text-center text-sm text-muted-foreground mb-6">Clips, videos, and posts from INVICTUS</p>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mb-8 overflow-x-auto pb-1">
          {TAB_CONFIG.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all shrink-0 ${
                tab === id
                  ? "bg-primary text-primary-foreground shadow"
                  : "bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/8 border border-white/5"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}

          {!loading && feed && (
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <span className="text-xs text-muted-foreground hidden sm:block">
                Updated {new Date(feed.cachedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
              <button
                onClick={() => void loadFeed()}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Instagram tab */}
        {tab === "instagram" && (
          <div>
            <div className="flex items-center gap-2 mb-5">
              <SiInstagram className="w-5 h-5" style={{ color: "#E1306C" }} />
              <h2 className="text-base font-bold text-foreground">Follow on Instagram</h2>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noreferrer"
                className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                @ljubicicleonn <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              className="group flex flex-col items-center justify-center gap-4 rounded-xl border border-white/5 hover:border-white/15 transition-all py-16 px-6 text-center"
              style={{ background: "#0D1117" }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "linear-gradient(45deg, #F58529, #DD2A7B, #8134AF, #515BD4)" }}
              >
                <SiInstagram className="w-7 h-7 text-white" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground">@ljubicicleonn</p>
                <p className="text-sm text-muted-foreground mt-1">Photos, stories, and behind-the-scenes from INVICTUS</p>
              </div>
              <span className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-transform group-hover:scale-105"
                style={{ background: "linear-gradient(45deg, #F58529, #DD2A7B, #8134AF, #515BD4)" }}>
                View on Instagram <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </a>
          </div>
        )}

        {/* Kick tab */}
        {tab === "kick" && (
          <div className="space-y-12">
            {/* Most Popular */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <SiKick className="w-5 h-5 text-[#53FC18]" />
                <h2 className="text-base font-bold text-foreground">Most Popular</h2>
                <a
                  href="https://kick.com/invictusleon/clips?sort=view&range=all"
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-[#53FC18] transition-colors"
                >
                  View all clips <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {loading ? (
                <GridSkeleton />
              ) : error || !feed?.kickPopular?.length ? (
                <div className="py-16 text-center">
                  <SiKick className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
                  <p className="text-sm text-muted-foreground">No clips found right now</p>
                  <a
                    href="https://kick.com/invictusleon/clips"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-sm text-[#53FC18] hover:underline"
                  >
                    Watch on Kick <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {feed.kickPopular.map((c) => <KickCard key={c.clipUrl} c={c} />)}
                </div>
              )}
            </div>

            {/* Most Recent */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <SiKick className="w-5 h-5 text-[#53FC18]" />
                <h2 className="text-base font-bold text-foreground">Most Recent</h2>
                <a
                  href="https://kick.com/invictusleon/clips"
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-[#53FC18] transition-colors"
                >
                  View all clips <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {loading ? (
                <GridSkeleton />
              ) : error || !feed?.kickRecent?.length ? (
                <div className="py-16 text-center">
                  <SiKick className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
                  <p className="text-sm text-muted-foreground">No clips found right now</p>
                  <a
                    href="https://kick.com/invictusleon/clips"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-sm text-[#53FC18] hover:underline"
                  >
                    Watch on Kick <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {feed.kickRecent.map((c) => <KickCard key={c.clipUrl} c={c} />)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* X Posts tab */}
        {tab === "x" && (
          <div>
            <div className="flex items-center gap-2 mb-5">
              <SiX className="w-4 h-4 text-foreground" />
              <h2 className="text-base font-bold text-foreground">Latest Posts</h2>
              <a
                href="https://x.com/ljubicicleon"
                target="_blank"
                rel="noreferrer"
                className="ml-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                @ljubicicleon <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {loading ? (
              <TweetSkeleton />
            ) : error || !feed?.tweets?.length ? (
              <div className="py-16 text-center">
                <SiX className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
                <p className="text-sm text-muted-foreground">Couldn't load posts right now</p>
                <a
                  href="https://x.com/ljubicicleon"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm text-foreground hover:underline"
                >
                  View on X <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
                {feed.tweets.map((t) => <TweetCard key={t.id} t={t} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
