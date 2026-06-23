import { Router } from "express";
import crypto from "crypto";
import { db } from "@workspace/db";
import { settingsTable, usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

declare module "express-session" {
  interface SessionData {
    kickState?: string;
    kickCodeVerifier?: string;
    kickBotState?: string;
    kickBotCodeVerifier?: string;
    user?: {
      id: string | number;
      username: string;
      profilePic: string | null;
    };
  }
}

const router = Router();

const KICK_CLIENT_ID = process.env.KICK_CLIENT_ID!;
const KICK_CLIENT_SECRET = process.env.KICK_CLIENT_SECRET!;
const KICK_AUTH_URL = "https://id.kick.com/oauth/authorize";
const KICK_TOKEN_URL = "https://id.kick.com/oauth/token";
const KICK_USERS_URL = "https://api.kick.com/public/v1/users";

const PRODUCTION_DOMAIN = "rekzrewards.com";

function getCallbackUrl(req: import("express").Request): string {
  if (process.env.NODE_ENV === "production") return `https://${PRODUCTION_DOMAIN}/api/auth/kick/callback`;
  const proto = (req.headers["x-forwarded-proto"] as string) || "http";
  const host = req.headers.host || "localhost";
  return `${proto}://${host}/api/auth/kick/callback`;
}

function getBotCallbackUrl(req: import("express").Request): string {
  if (process.env.NODE_ENV === "production") return `https://${PRODUCTION_DOMAIN}/api/auth/kick/bot/callback`;
  const proto = (req.headers["x-forwarded-proto"] as string) || "http";
  const host = req.headers.host || "localhost";
  return `${proto}://${host}/api/auth/kick/bot/callback`;
}

function generateCodeVerifier(): string {
  return crypto.randomBytes(32).toString("base64url");
}

function generateCodeChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

router.get("/auth/kick", (req, res) => {
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = crypto.randomBytes(16).toString("hex");

  req.session.kickState = state;
  req.session.kickCodeVerifier = codeVerifier;

  const callbackUrl = getCallbackUrl(req);

  const params = new URLSearchParams({
    client_id: KICK_CLIENT_ID,
    redirect_uri: callbackUrl,
    response_type: "code",
    scope: "user:read",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  res.redirect(`${KICK_AUTH_URL}?${params}`);
});

router.get("/auth/kick/callback", async (req, res) => {
  const { code, state, error } = req.query as Record<string, string>;

  if (error || !code) {
    return res.redirect("/?auth=error");
  }

  if (state !== req.session.kickState) {
    return res.redirect("/?auth=error");
  }

  const codeVerifier = req.session.kickCodeVerifier!;
  delete req.session.kickState;
  delete req.session.kickCodeVerifier;

  const callbackUrl = getCallbackUrl(req);

  try {
    const tokenRes = await fetch(KICK_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: KICK_CLIENT_ID,
        client_secret: KICK_CLIENT_SECRET,
        redirect_uri: callbackUrl,
        code,
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      req.log.error({ status: tokenRes.status }, "Kick token exchange failed");
      return res.redirect("/?auth=error");
    }

    const tokenData = (await tokenRes.json()) as { access_token: string; refresh_token?: string };
    const accessToken = tokenData.access_token;

    const userRes = await fetch(KICK_USERS_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userRes.ok) {
      req.log.error({ status: userRes.status }, "Kick user fetch failed");
      return res.redirect("/?auth=error");
    }

    const userData = (await userRes.json()) as {
      data?: Array<{ user_id?: number; username?: string; profile_pic?: string }>;
    };
    const user = userData.data?.[0] ?? ({} as Record<string, unknown>);

    const kickId = String((user as any).user_id ?? (user as any).id ?? "");
    const kickUsername = String((user as any).username ?? (user as any).name ?? "Unknown");
    const profilePic: string | null = (user as any).profile_pic ?? (user as any).profile_picture ?? null;

    req.session.user = { id: kickId, username: kickUsername, profilePic };

    try {
      await db
        .insert(usersTable)
        .values({ kickId, kickUsername, profilePic, lastSeenAt: new Date() })
        .onConflictDoUpdate({
          target: usersTable.kickId,
          set: { kickUsername, profilePic, lastSeenAt: new Date() },
        });
    } catch (err) {
      req.log.warn({ err }, "Failed to upsert user on login");
    }

    // Save token for any admin (rekztv/azlo26) so the bot can send chat messages
    const ADMIN_USERNAMES = ["rekztv", "azlo26"];
    if (ADMIN_USERNAMES.includes(kickUsername.toLowerCase())) {
      try {
        await db
          .insert(settingsTable)
          .values({ key: "kick_broadcaster_token", value: accessToken })
          .onConflictDoUpdate({ target: settingsTable.key, set: { value: accessToken } });
        if (tokenData.refresh_token) {
          await db
            .insert(settingsTable)
            .values({ key: "kick_broadcaster_refresh_token", value: tokenData.refresh_token })
            .onConflictDoUpdate({ target: settingsTable.key, set: { value: tokenData.refresh_token } });
        }
        req.log.info("Broadcaster token saved for bot use");
      } catch (err) {
        req.log.warn({ err }, "Failed to save broadcaster token");
      }
    }

    return res.redirect("/");
  } catch (err) {
    req.log.error({ err }, "Kick OAuth error");
    return res.redirect("/?auth=error");
  }
});

router.get("/auth/me", async (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  try {
    const rows = await db
      .select({ stakeUsername: usersTable.stakeUsername, xUsername: usersTable.xUsername })
      .from(usersTable)
      .where(eq(usersTable.kickId, String(req.session.user.id)))
      .limit(1);
    return res.json({ ...req.session.user, stakeUsername: rows[0]?.stakeUsername ?? null, xUsername: rows[0]?.xUsername ?? null });
  } catch {
    return res.json({ ...req.session.user, stakeUsername: null, xUsername: null });
  }
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid", { path: "/" });
    res.json({ success: true });
  });
});

router.get("/auth/kick/bot", (req, res) => {
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state = crypto.randomBytes(16).toString("hex");

  req.session.kickBotState = state;
  req.session.kickBotCodeVerifier = codeVerifier;

  const callbackUrl = getBotCallbackUrl(req);

  const params = new URLSearchParams({
    client_id: KICK_CLIENT_ID,
    redirect_uri: callbackUrl,
    response_type: "code",
    scope: "user:read chat:write",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  res.redirect(`${KICK_AUTH_URL}?${params}`);
});

router.get("/auth/kick/bot/callback", async (req, res) => {
  const { code, state, error } = req.query as Record<string, string>;

  if (error || !code) {
    return res.status(400).send("Bot auth failed: " + (error ?? "no code"));
  }

  if (state !== req.session.kickBotState) {
    return res.status(400).send("Bot auth failed: state mismatch");
  }

  const codeVerifier = req.session.kickBotCodeVerifier!;
  delete req.session.kickBotState;
  delete req.session.kickBotCodeVerifier;

  const callbackUrl = getBotCallbackUrl(req);

  try {
    const tokenRes = await fetch(KICK_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: KICK_CLIENT_ID,
        client_secret: KICK_CLIENT_SECRET,
        redirect_uri: callbackUrl,
        code,
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      const body = await tokenRes.text();
      req.log.error({ status: tokenRes.status, body }, "Bot token exchange failed");
      return res.status(500).send("Token exchange failed");
    }

    const tokenData = (await tokenRes.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
    };

    await db
      .insert(settingsTable)
      .values({ key: "kick_bot_token", value: tokenData.access_token })
      .onConflictDoUpdate({
        target: settingsTable.key,
        set: { value: tokenData.access_token, updatedAt: new Date() },
      });

    if (tokenData.refresh_token) {
      await db
        .insert(settingsTable)
        .values({ key: "kick_bot_refresh_token", value: tokenData.refresh_token })
        .onConflictDoUpdate({
          target: settingsTable.key,
          set: { value: tokenData.refresh_token!, updatedAt: new Date() },
        });
    }

    // Fetch the bot account's user ID — needed for broadcaster_user_id in chat send
    try {
      const userRes = await fetch(KICK_USERS_URL, {
        headers: { Authorization: `Bearer ${tokenData.access_token}`, Accept: "application/json" },
      });
      if (userRes.ok) {
        const userData = (await userRes.json()) as { data?: Array<{ user_id?: number }> };
        const userId = userData.data?.[0]?.user_id;
        if (userId) {
          await db
            .insert(settingsTable)
            .values({ key: "kick_bot_user_id", value: String(userId) })
            .onConflictDoUpdate({
              target: settingsTable.key,
              set: { value: String(userId), updatedAt: new Date() },
            });
          req.log.info({ userId }, "Bot broadcaster user ID saved");
        } else {
          req.log.warn({ userData: JSON.stringify(userData).slice(0, 200) }, "Could not extract user_id from Kick users response");
        }
      } else {
        req.log.warn({ status: userRes.status }, "Failed to fetch bot user info from Kick");
      }
    } catch (err) {
      req.log.warn({ err }, "Non-fatal: failed to save bot user ID");
    }

    req.log.info("Bot token saved to database — chat replies enabled");

    return res.send(`
      <html><body style="font-family:sans-serif;padding:2rem;background:#111;color:#fff">
        <h2 style="color:#10b981">✅ Bot authorized!</h2>
        <p>The chat bot can now reply to <strong>!points</strong> commands in your Kick chat.</p>
        <p><a href="/" style="color:#10b981">← Back to site</a></p>
      </body></html>
    `);
  } catch (err) {
    req.log.error({ err }, "Bot OAuth error");
    return res.status(500).send("Internal error");
  }
});

router.get("/auth/kick/bot/status", async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, "kick_bot_token"));
    const hasToken = rows.length > 0;
    const updatedAt = rows[0]?.updatedAt ?? null;
    return res.json({ authorized: hasToken, updatedAt });
  } catch {
    return res.json({ authorized: false, updatedAt: null });
  }
});

export default router;
