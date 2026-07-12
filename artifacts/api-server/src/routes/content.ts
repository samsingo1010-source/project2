import { Router } from "express";
import https from "https";
import { logger } from "../lib/logger.js";

const router = Router();

const YT_CHANNEL_ID = "UCXe_JvepomPKM34bPsQxhlA";
const YT_RSS = `https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL_ID}`;
const KICK_CLIPS_POPULAR_URL = "https://kick.com/invictusleon/clips?sort=view&range=all";
const KICK_CLIPS_RECENT_URL = "https://kick.com/invictusleon/clips?sort=date&range=all";
const JINA_POPULAR_URL = `https://r.jina.ai/${KICK_CLIPS_POPULAR_URL}`;
const JINA_RECENT_URL = `https://r.jina.ai/${KICK_CLIPS_RECENT_URL}`;
const NITTER_RSS = "https://nitter.net/ljubicicleon/rss";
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
  title: string;
  category: string;
  timeAgo: string;
  views: number;
}

interface Tweet {
  id: string;
  text: string;
  html: string;
  images: string[];
  pubDate: string;
  twitterUrl: string;
}

interface ContentCache {
  at: number;
  youtube: YTVideo[];
  kickPopular: KickClip[];
  kickRecent: KickClip[];
  tweets: Tweet[];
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

// Parses "1.2K", "3.4M", or plain "913" view-count strings into a number.
function parseViewCount(raw: string): number {
  const m = raw.trim().match(/^([\d.]+)\s*([KM])?$/i);
  if (!m) return parseInt(raw) || 0;
  const n = parseFloat(m[1]);
  const mult = m[2]?.toUpperCase() === "M" ? 1_000_000 : m[2]?.toUpperCase() === "K" ? 1_000 : 1;
  return Math.round(n * mult);
}

function parseKickClips(md: string): KickClip[] {
  const clips: KickClip[] = [];
  // Current Jina markdown format (blank lines between every element), with an
  // optional leading clip-duration line (e.g. "00:30") before the view count.
  // View counts may be abbreviated (e.g. "4.5K views", "913 views"):
  //   [00:30]
  //
  //   N[.N][K|M] views
  //
  //   ![thumb](THUMB_URL)
  //
  //   [![profile](PROFILE_URL)](https://kick.com/invictusleon)
  //
  //   [Invictusleon](url "Invictusleon")CLIP TITLE
  //
  //   [CATEGORY](url)[·TIME ago](CLIP_URL)
  const re =
    /(?:^|\n)(?:\d{2}:\d{2}\n\n)?([\d.]+[KM]?) views\n\n!\[[^\]]*\]\(([^)]+)\)\n\n\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)\n\n\[[^\]]+\]\([^)\s]+(?:\s"[^"]+")?\)([^\n]*)\n\n\[([^\]]+)\]\([^)]+\)\[·([^\]]+)\]\(([^)]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(md)) !== null) {
    clips.push({
      views: parseViewCount(m[1]),
      thumbnailUrl: m[2],
      title: m[3].trim(),
      category: m[4],
      timeAgo: m[5],
      clipUrl: m[6],
    });
  }
  return clips;
}

// Nitter serves images as https://nitter.net/pic/pbs.twimg.com%2Fmedia%2FXXX.jpg
// (full domain embedded) or https://nitter.net/pic/media%2FXXX.jpg (relative —
// implicitly on pbs.twimg.com). Normalize both to a direct, absolute URL.
function nitterImgToTwitter(src: string): string {
  const m = src.match(/\/pic\/(.+)$/);
  if (!m) return src;
  const decoded = decodeURIComponent(m[1]);
  if (/^https?:\/\//.test(decoded)) return decoded;
  if (decoded.startsWith("pbs.twimg.com/") || decoded.startsWith("video.twimg.com/")) {
    return `https://${decoded}`;
  }
  return `https://pbs.twimg.com/${decoded}`;
}

function parseNitterRSS(xml: string): Tweet[] {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  return items.map((m) => {
    const raw = m[1];
    const title = (raw.match(/<title><!\[CDATA\[([^\]]*)\]\]>/) ?? raw.match(/<title>([^<]+)</))?.[1]?.trim() ?? "";
    const descMatch = raw.match(/<description><!\[CDATA\[([\s\S]*?)\]\]>/);
    const htmlDesc = descMatch?.[1] ?? "";
    const pubDate = (raw.match(/<pubDate>([^<]+)<\/pubDate>/) ?? [])[1] ?? "";
    const nitterLink = (raw.match(/<link>([^<]+)<\/link>/) ?? [])[1] ?? "";
    // Prefer the numeric status ID from the link — the <guid> tag isn't
    // consistently numeric (some items use a full URL as the guid instead
    // of isPermaLink="false"+digits), which was silently dropping any post
    // with an image/video attached.
    const id =
      (nitterLink.match(/status\/(\d+)/) ?? [])[1] ??
      (raw.match(/<guid[^>]*>(\d+)<\/guid>/) ?? [])[1] ??
      "";
    const twitterUrl = nitterLink.replace("https://nitter.net/", "https://x.com/").replace(/#m$/, "");

    // Extract images from description: actual <img> photos, plus <video poster>
    // thumbnails as a stand-in since we don't embed video playback. Scoped to
    // <img>/<video poster> attributes specifically so raw .mp4 <source> URLs
    // (not real images) never end up in the images list.
    const imgMatches = [...htmlDesc.matchAll(/<img[^>]+src="(https?:\/\/nitter\.net\/pic\/[^"]+)"/g)];
    const posterMatches = [...htmlDesc.matchAll(/<video[^>]+poster="(https?:\/\/nitter\.net\/pic\/[^"]+)"/g)];
    const images = [...imgMatches, ...posterMatches].map((img) => nitterImgToTwitter(img[1]));

    // Strip HTML tags for plain text
    const text = title || htmlDesc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 280);

    return { id, text, html: htmlDesc, images, pubDate, twitterUrl };
  }).filter((t) => t.id);
}

async function fetchYoutube(): Promise<YTVideo[]> {
  const res = await fetch(YT_RSS);
  if (!res.ok) throw new Error(`YouTube RSS ${res.status}`);
  return parseYoutubeRSS(await res.text());
}

async function fetchKickClips(jinaUrl: string): Promise<KickClip[]> {
  const res = await fetch(jinaUrl, {
    headers: { Accept: "text/plain", "X-Timeout": "15" },
  });
  if (!res.ok) throw new Error(`Jina/Kick ${res.status}`);
  return parseKickClips(await res.text());
}

// Use https module (HTTP/1.1) — nitter.net blocks HTTP/2 from Node.js fetch
function httpsGet(url: string, headers: Record<string, string> = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = https.request(
      {
        hostname: parsed.hostname,
        path: parsed.pathname + parsed.search,
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
          ...headers,
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          if (res.statusCode && res.statusCode >= 400)
            reject(new Error(`HTTP ${res.statusCode}`));
          else resolve(Buffer.concat(chunks).toString("utf8"));
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

async function fetchTweets(): Promise<Tweet[]> {
  const text = await httpsGet(NITTER_RSS);
  if (!text.includes("<item>")) throw new Error("Nitter returned empty feed");
  return parseNitterRSS(text);
}

async function getContentFeed(): Promise<ContentCache> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache;

  const [ytResult, kickPopularResult, kickRecentResult, tweetResult] = await Promise.allSettled([
    fetchYoutube(),
    fetchKickClips(JINA_POPULAR_URL),
    fetchKickClips(JINA_RECENT_URL),
    fetchTweets(),
  ]);

  const youtube = ytResult.status === "fulfilled" ? ytResult.value : (cache?.youtube ?? []);
  const kickPopular = kickPopularResult.status === "fulfilled" ? kickPopularResult.value : (cache?.kickPopular ?? []);
  const kickRecent = kickRecentResult.status === "fulfilled" ? kickRecentResult.value : (cache?.kickRecent ?? []);
  const tweets = tweetResult.status === "fulfilled" ? tweetResult.value : (cache?.tweets ?? []);

  if (ytResult.status === "rejected") logger.warn({ err: ytResult.reason }, "YouTube fetch failed");
  if (kickPopularResult.status === "rejected") logger.warn({ err: kickPopularResult.reason }, "Kick (popular) fetch failed");
  if (kickRecentResult.status === "rejected") logger.warn({ err: kickRecentResult.reason }, "Kick (recent) fetch failed");
  if (tweetResult.status === "rejected") logger.warn({ err: tweetResult.reason }, "Nitter fetch failed");

  cache = { at: Date.now(), youtube, kickPopular, kickRecent, tweets };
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
      kickPopular: feed.kickPopular.slice(0, 12),
      kickRecent: feed.kickRecent.slice(0, 12),
      tweets: feed.tweets.slice(0, 20),
      cachedAt: new Date(feed.at).toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch content feed");
    res.status(500).json({ error: "Failed to load content" });
  }
});

export default router;
