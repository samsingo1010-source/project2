import { Router } from "express";

const router = Router();

router.get("/kick/status", async (req, res) => {
  try {
    const response = await fetch("https://kick.com/api/v1/channels/rekztv", {
      headers: {
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; rekztv-site/1.0)",
      },
    });

    if (!response.ok) {
      return res.json({ isLive: false });
    }

    const data = await response.json() as Record<string, unknown>;
    const livestream = data.livestream as Record<string, unknown> | null;

    if (!livestream) {
      return res.json({ isLive: false });
    }

    const thumbnail = (livestream.thumbnail as Record<string, string> | null)?.url ?? null;
    const viewerCount = typeof livestream.viewer_count === "number" ? livestream.viewer_count : 0;
    const title = typeof livestream.session_title === "string" ? livestream.session_title : null;

    res.json({ isLive: true, viewerCount, thumbnail, title });
  } catch (err) {
    req.log.warn({ err }, "Failed to fetch Kick status");
    res.json({ isLive: false });
  }
});

export default router;
