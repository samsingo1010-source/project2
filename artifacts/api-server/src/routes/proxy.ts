import { Router } from "express";
import https from "https";
import http from "http";

const router = Router();

const ALLOWED_HOSTS = ["files.kick.com", "static.kick.com", "d2egosedh74ek2.cloudfront.net"];

router.get("/proxy/image", (req, res) => {
  const raw = req.query["url"];
  if (typeof raw !== "string" || !raw) {
    res.status(400).json({ error: "url query param required" });
    return;
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    res.status(400).json({ error: "invalid url" });
    return;
  }

  if (!ALLOWED_HOSTS.some((h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`))) {
    res.status(403).json({ error: "host not allowed" });
    return;
  }

  const transport = parsed.protocol === "https:" ? https : http;

  const upstream = transport.get(
    raw,
    {
      headers: {
        "User-Agent": "Mozilla/5.0",
        Referer: "https://kick.com/",
        Accept: "image/webp,image/avif,image/*,*/*;q=0.8",
      },
    },
    (upstream) => {
      const ct = upstream.headers["content-type"] ?? "image/jpeg";
      res.setHeader("Content-Type", ct);
      res.setHeader("Cache-Control", "public, max-age=86400");
      res.status(upstream.statusCode ?? 200);
      upstream.pipe(res);
    },
  );

  upstream.on("error", () => {
    if (!res.headersSent) res.status(502).json({ error: "upstream error" });
  });
});

export default router;
