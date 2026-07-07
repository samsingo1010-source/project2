import { Router } from "express";
import { logger } from "../lib/logger.js";

const router = Router();

const YT_CHANNEL_ID = "UCXe_JvepomPKM34bPsQxhlA";
const YT_RSS = `https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL_ID}`;
const KICK_CLIPS_URL = "https://kick.com/vinnyvh/clips";
const JINA_URL = `https://r.jina.ai/${KICK_CLIPS_URL}`;
const CACHE_TTL_MS = 30 * 60 * 1000;

interface YTVideo {
  videoId: string;
  title: string;
  published: string;
  thumbnail: string;
  views: string | null;
}

interface KickClip {
  thumbnailUrl: string;
  clipUrl: string;
  category: string;
  timeAgo: string;
  views: number;
}

interface ContentCache {
  at: number;
  youtube: YTVideo[];
  kick: KickClip[];
}

let cache: ContentCache | null = null;

function parseYoutubeRSS(xml: string): YTVideo[] {
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  return entries.map((m) => {
    const e = m[1];
    return {
      videoId: (e.match(/yt:videoId>([^<]+)</) ?? [])[1] ?? "",
      title: (e.match(/<title>([^<]+)<\/title>/) ?? [])[1] ?? "",
      published: (e.match(/<published>([^<]+)<\/published>/) ?? [])[1] ?? "",
      thumbnail:
        (e.match(/media:thumbnail[^>]+url="([^"]+)"/) ?? [])[1] ??
        `https://i.ytimg.com/vi/${(e.match(/yt:videoId>([^<]+)</) ?? [])[1]}/hqdefault.jpg`,
      views: (e.match(/media:statistics[^>]+views="([^"]+)"/) ?? [])[1] ?? null,
    };
  }).filter((v) => v.videoId);
}

function parseKickClips(md: string): KickClip[] {
  const clips: KickClip[] = [];
  // Pattern: "N views\n![...VinnyVH...](THUMB)\n[CATEGORY](url)[·TIME](CLIP_URL)"
  const re =
    /(\d+) views\n!\[[^\]]*VinnyVH[^\]]*\]\(([^)]+)\)\n\[([^\]]+)\]\([^)]+\)\[·([^\]]+)\]\(([^)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(md)) !== null) {
    clips.push({
      views: parseInt(m[1]),
      thumbnailUrl: m[2],
      category: m[3],
      timeAgo: m[4],
      clipUrl: m[5],
    });
  }
  return clips;
}

async function fetchYoutube(): Promise<YTVideo[]> {
  const res = await fetch(YT_RSS);
  if (!res.ok) throw new Error(`YouTube RSS ${res.status}`);
  return parseYoutubeRSS(await res.text());
}

async function fetchKickClips(): Promise<KickClip[]> {
  const res = await fetch(JINA_URL, {
    headers: { Accept: "text/plain", "X-Timeout": "15" },
  });
  if (!res.ok) throw new Error(`Jina/Kick ${res.status}`);
  return parseKickClips(await res.text());
}

async function getContentFeed(): Promise<ContentCache> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache;

  const [ytResult, kickResult] = await Promise.allSettled([
    fetchYoutube(),
    fetchKickClips(),
  ]);

  const youtube = ytResult.status === "fulfilled" ? ytResult.value : (cache?.youtube ?? []);
  const kick = kickResult.status === "fulfilled" ? kickResult.value : (cache?.kick ?? []);

  if (ytResult.status === "rejected") logger.warn({ err: ytResult.reason }, "YouTube fetch failed");
  if (kickResult.status === "rejected") logger.warn({ err: kickResult.reason }, "Kick fetch failed");

  cache = { at: Date.now(), youtube, kick };
  return cache;
}

// Warm cache on startup
setTimeout(() => { void getContentFeed(); }, 8000);

// ── GET /content/feed ─────────────────────────────────────────────────────────
router.get("/content/feed", async (req, res) => {
  try {
    const feed = await getContentFeed();
    res.json({
      youtube: feed.youtube.slice(0, 12),
      kick: feed.kick.slice(0, 12),
      cachedAt: new Date(feed.at).toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch content feed");
    res.status(500).json({ error: "Failed to load content" });
  }
});

export default router;
