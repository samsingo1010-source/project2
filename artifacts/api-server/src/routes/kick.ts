import { Router } from "express";

const router = Router();

const KICK_HEADERS = {
  Accept: "application/json",
  "Accept-Language": "en-US,en;q=0.9",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Referer: "https://kick.com/",
  Origin: "https://kick.com",
};

type LiveInfo = { isLive: boolean; viewerCount: number; thumbnail: string | null; title: string | null };

async function fetchLiveStatus(): Promise<LiveInfo> {
  const urls = [
    "https://kick.com/api/v2/channels/rekztv",
    "https://kick.com/api/v1/channels/rekztv",
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: KICK_HEADERS });
      if (!res.ok) continue;

      const data = await res.json() as Record<string, unknown>;

      // v2/v1 shape: { livestream: {...} | null }
      const ls = (data.livestream ?? data.live_stream) as Record<string, unknown> | null | undefined;
      if (ls && typeof ls === "object") {
        return {
          isLive: true,
          viewerCount: typeof ls.viewer_count === "number" ? ls.viewer_count : 0,
          thumbnail: (ls.thumbnail as Record<string, string> | null)?.url ?? null,
          title: typeof ls.session_title === "string" ? ls.session_title : null,
        };
      }

      // Some API versions use a top-level is_live boolean
      if (data.is_live === true) {
        return { isLive: true, viewerCount: 0, thumbnail: null, title: null };
      }

      // Explicitly offline
      if (ls === null || data.is_live === false) {
        return { isLive: false, viewerCount: 0, thumbnail: null, title: null };
      }
    } catch {
      continue;
    }
  }

  return { isLive: false, viewerCount: 0, thumbnail: null, title: null };
}

router.get("/kick/status", async (req, res) => {
  try {
    const status = await fetchLiveStatus();
    req.log.info({ isLive: status.isLive }, "Kick live status");
    res.json(status);
  } catch (err) {
    req.log.warn({ err }, "Failed to fetch Kick status");
    res.json({ isLive: false, viewerCount: 0, thumbnail: null, title: null });
  }
});

export default router;
