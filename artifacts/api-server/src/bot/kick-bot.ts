import WebSocket from "ws";
import { db } from "@workspace/db";
import { viewerPointsTable, settingsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const PUSHER_KEY = process.env.KICK_PUSHER_KEY ?? "32cbd69e4b950bf97679";
const PUSHER_HOST = process.env.KICK_WS_HOST ?? "ws-us2.pusher.com";

function pusherUrl(): string {
  return `wss://${PUSHER_HOST}/app/${PUSHER_KEY}?protocol=7&client=js&version=8.5.0&flash=false`;
}
const CHANNEL_NAME = process.env.KICK_CHANNEL ?? "rekztv";
const POINTS_PER_INTERVAL = 5;
const INTERVAL_MS = 5 * 60 * 1000;
const TOKEN_REFRESH_MS = 30 * 60 * 1000;

let chatroomId: number | null = null;
let channelId: number | null = null;     // for channel.{channelId} Pusher sub
let broadcasterUserId: number | null = null; // for chat:write API
let streamIsLive = false;
let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
const currentChatters = new Set<string>();
let cachedBotToken: string | null = null;

// App-level token via client_credentials — no user OAuth needed.
// Kick may issue these for registered apps even without scope pre-approval.
let cachedAppToken: string | null = null;
let appTokenExpiresAt = 0;

async function getAppToken(): Promise<string | null> {
  if (cachedAppToken && Date.now() < appTokenExpiresAt) return cachedAppToken;
  const clientId = process.env.KICK_CLIENT_ID;
  const clientSecret = process.env.KICK_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  try {
    const res = await fetch("https://id.kick.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: "chat:write",
      }),
    });
    const body = await res.text();
    if (!res.ok) {
      logger.warn({ status: res.status, body }, "App token: client_credentials request failed");
      return null;
    }
    const data = JSON.parse(body) as { access_token?: string; expires_in?: number };
    if (!data.access_token) return null;
    cachedAppToken = data.access_token;
    appTokenExpiresAt = Date.now() + ((data.expires_in ?? 3600) - 60) * 1000;
    logger.info("App token: client_credentials token obtained");
    return cachedAppToken;
  } catch (err) {
    logger.warn({ err }, "App token: fetch error");
    return null;
  }
}

async function getBotToken(): Promise<string | null> {
  if (cachedBotToken) return cachedBotToken;
  const envToken = process.env.KICK_BOT_TOKEN;
  if (envToken) {
    cachedBotToken = envToken;
    return envToken;
  }
  try {
    const rows = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, "kick_bot_token"));
    if (rows[0]?.value) {
      cachedBotToken = rows[0].value;
      return cachedBotToken;
    }
  } catch (err) {
    logger.warn({ err }, "Failed to fetch bot token from DB");
  }
  return null;
}

// Broadcaster token — saved when rekztv logs into rekzrewards.com.
// The broadcaster always has permission to post in their own chat.
let cachedBroadcasterToken: string | null = null;

async function getBroadcasterToken(): Promise<string | null> {
  if (cachedBroadcasterToken) return cachedBroadcasterToken;
  try {
    const rows = await db
      .select()
      .from(settingsTable)
      .where(eq(settingsTable.key, "kick_broadcaster_token"));
    if (rows[0]?.value) {
      cachedBroadcasterToken = rows[0].value;
      return cachedBroadcasterToken;
    }
  } catch (err) {
    logger.warn({ err }, "Failed to fetch broadcaster token from DB");
  }
  return null;
}

export function clearBroadcasterTokenCache(): void {
  cachedBroadcasterToken = null;
}

interface ChannelInfo {
  chatroomId: number;
  channelId: number | null;       // data.id — used for channel.{channelId} Pusher sub
  broadcasterUserId: number | null; // data.user_id — used in v1 chat API
  isLive: boolean;                 // current livestream state from API response
}

async function fetchChannelInfo(): Promise<ChannelInfo> {
  const envChatroomId = process.env.KICK_CHATROOM_ID;
  const envUserId = process.env.KICK_BROADCASTER_USER_ID;
  const envChannelId = process.env.KICK_CHANNEL_ID;

  const urls = [
    `https://kick.com/api/v2/channels/${CHANNEL_NAME}`,
    `https://kick.com/api/v1/channels/${CHANNEL_NAME}`,
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "Accept-Language": "en-US,en;q=0.9",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Referer: "https://kick.com/",
          Origin: "https://kick.com",
        },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        id?: number;
        user_id?: number;
        user?: { id?: number };
        chatroom?: { id?: number };
        livestream?: unknown;
        live_stream?: unknown;
        is_live?: boolean;
      };
      logger.info({ data: JSON.stringify(data).slice(0, 500) }, "Channel API response (truncated)");

      const roomId = envChatroomId ? Number(envChatroomId) : data.chatroom?.id;
      if (!roomId) continue;

      const chId = envChannelId ? Number(envChannelId) : (data.id ?? null);
      const bUserId = envUserId
        ? Number(envUserId)
        : (data.user_id ?? data.user?.id ?? null);

      const ls = data.livestream ?? data.live_stream;
      const isLive = (ls !== null && ls !== undefined && typeof ls === "object") || data.is_live === true;

      return { chatroomId: roomId, channelId: chId ?? null, broadcasterUserId: bUserId ?? null, isLive };
    } catch {
      continue;
    }
  }

  if (envChatroomId) {
    return {
      chatroomId: Number(envChatroomId),
      channelId: envChannelId ? Number(envChannelId) : null,
      broadcasterUserId: envUserId ? Number(envUserId) : null,
      isLive: false,
    };
  }

  throw new Error("Could not fetch channel info. Set KICK_CHATROOM_ID env var to bypass.");
}

async function trySendViaToken(token: string, message: string, label: string): Promise<boolean> {
  if (!chatroomId) return false;
  const attempts: Array<{ url: string; body: string }> = [];

  if (broadcasterUserId) {
    attempts.push({
      url: "https://api.kick.com/public/v1/chat",
      body: JSON.stringify({ broadcaster_user_id: broadcasterUserId, content: message, type: "message" }),
    });
  }
  attempts.push({
    url: `https://kick.com/api/v2/messages/send/${chatroomId}`,
    body: JSON.stringify({ content: message, type: "message" }),
  });

  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: attempt.body,
      });
      if (res.ok) {
        logger.info({ url: attempt.url, tokenLabel: label }, "Chat message sent");
        return true;
      }
      const body = await res.text();
      logger.warn({ status: res.status, body, url: attempt.url, tokenLabel: label }, "Chat attempt failed");
    } catch (err) {
      logger.warn({ err, url: attempt.url, tokenLabel: label }, "Error sending chat message");
    }
  }
  return false;
}

async function sendChatMessage(message: string): Promise<void> {
  if (!chatroomId) return;

  // 1. Broadcaster token — rekztv's own token, always permitted in his channel
  const broadcasterToken = await getBroadcasterToken();
  if (broadcasterToken) {
    const ok = await trySendViaToken(broadcasterToken, message, "broadcaster");
    if (ok) return;
    // Token may have expired — clear cache so next login refreshes it
    cachedBroadcasterToken = null;
  }

  // 2. Bot user token (from /api/auth/kick/bot OAuth or manual paste)
  const botToken = await getBotToken();
  if (!botToken) {
    logger.warn("sendChatMessage: no token available — rekztv should log in at rekzrewards.com");
    return;
  }
  const ok = await trySendViaToken(botToken, message, "bot(user_oauth)");
  if (!ok) {
    cachedBotToken = null;
  }
}

async function handleCommand(username: string, command: string): Promise<void> {
  if (command === "!pts") {
    const rows = await db
      .select()
      .from(viewerPointsTable)
      .where(eq(viewerPointsTable.username, username))
      .limit(1);
    const pts = rows[0]?.points ?? 0;
    const hasToken = !!(await getBotToken());
    logger.info({ username, pts, willReply: hasToken }, "!points command received");
    if (!hasToken) {
      logger.warn("No bot token — cannot reply. Authorize at /api/auth/kick/bot");
      return;
    }
    await sendChatMessage(`@${username} you have ${pts} points! rekzPoints`);
  }
}

async function syncLiveStatus(): Promise<void> {
  try {
    const res = await fetch(`https://kick.com/api/v2/channels/${CHANNEL_NAME}`, {
      headers: {
        Accept: "application/json",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Referer: "https://kick.com/",
        Origin: "https://kick.com",
      },
    });
    if (!res.ok) return;
    const data = (await res.json()) as Record<string, unknown>;
    const ls = data.livestream ?? data.live_stream;
    const wasLive = streamIsLive;
    if (ls !== null && ls !== undefined && typeof ls === "object") {
      streamIsLive = true;
    } else if (ls === null || data.is_live === false) {
      streamIsLive = false;
    }
    if (streamIsLive !== wasLive) {
      logger.info({ streamIsLive }, "Stream live status changed (REST sync)");
    }
  } catch (err) {
    logger.warn({ err }, "syncLiveStatus: REST API error — keeping current state");
  }
}

async function awardPoints(): Promise<void> {
  if (currentChatters.size === 0) return;

  // streamIsLive is updated in real-time from Kick's channel Pusher events.
  // It is initialized from the REST API on startup.
  if (!streamIsLive) {
    logger.info("Streamer offline — skipping point award this interval");
    currentChatters.clear();
    return;
  }

  logger.info({ streamIsLive }, "Streamer live — awarding points");

  const chatters = [...currentChatters];
  currentChatters.clear();

  try {
    for (const username of chatters) {
      await db
        .insert(viewerPointsTable)
        .values({
          username,
          points: POINTS_PER_INTERVAL,
          lastSeenAt: new Date(),
        })
        .onConflictDoUpdate({
          target: viewerPointsTable.username,
          set: {
            points: sql`${viewerPointsTable.points} + ${POINTS_PER_INTERVAL}`,
            lastSeenAt: new Date(),
          },
        });
    }
    logger.info({ count: chatters.length, each: POINTS_PER_INTERVAL }, "Awarded points");
  } catch (err) {
    logger.error({ err }, "Failed to award points");
  }
}

interface PusherMessage {
  event: string;
  data: string;
  channel?: string;
}

interface ChatMessageData {
  content: string;
  sender: { username: string; id: number };
}

function connect(): void {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }

  const url = pusherUrl();
  logger.info({ url: url.split("?")[0] }, "Kick bot connecting");
  ws = new WebSocket(url);

  ws.on("open", () => {
    logger.info("Kick bot WebSocket connected");
    // Subscribe to chat messages
    ws!.send(
      JSON.stringify({
        event: "pusher:subscribe",
        data: { auth: "", channel: `chatrooms.${chatroomId}.v2` },
      }),
    );
    // Subscribe to channel-level stream lifecycle events (start/stop)
    if (channelId) {
      ws!.send(
        JSON.stringify({
          event: "pusher:subscribe",
          data: { auth: "", channel: `channel.${channelId}` },
        }),
      );
      logger.info({ channelId }, "Subscribed to Kick channel events");
    } else {
      logger.warn("channelId not available — stream start/stop events will NOT be tracked via Pusher");
    }
  });

  ws.on("message", (raw) => {
    const rawStr = raw.toString();
    let msg: PusherMessage;
    try {
      msg = JSON.parse(rawStr) as PusherMessage;
    } catch {
      logger.warn({ raw: rawStr.slice(0, 500) }, "WS: unparseable message");
      return;
    }

    // Log every event so we can see exactly what Kick sends
    logger.info({ event: msg.event, channel: msg.channel }, "WS: event received");

    if (msg.event === "pusher:subscription_succeeded") {
      logger.info({ channel: msg.channel }, "Pusher subscription confirmed");
      return;
    }

    // ── Stream lifecycle events on channel.{channelId} ──────────────────────
    // Kick fires these when the stream starts or stops.
    if (
      msg.event === "App\\Events\\LivestreamUpdated" ||
      msg.event === "App\\Events\\StreamerIsLive" ||
      msg.event === "App\\Events\\LivestreamStarted" ||
      msg.event === "App\\Events\\LivestreamEnded" ||
      msg.event === "App\\Events\\ChannelUpdated"
    ) {
      try {
        const d = JSON.parse(msg.data) as Record<string, unknown>;
        // A non-null livestream object means live; null/missing means offline
        const ch = d.channel as Record<string, unknown> | undefined;
        const ls = d.livestream ?? d.live_stream ?? ch?.livestream ?? ch?.live_stream;
        const wasLive = streamIsLive;

        if (msg.event === "App\\Events\\LivestreamStarted" || msg.event === "App\\Events\\StreamerIsLive") {
          streamIsLive = true;
        } else if (msg.event === "App\\Events\\LivestreamEnded") {
          streamIsLive = false;
        } else if (ls !== undefined) {
          streamIsLive = ls !== null && typeof ls === "object";
        }

        if (streamIsLive !== wasLive) {
          logger.info({ streamIsLive, event: msg.event }, "Stream live status changed");
        }
      } catch {
        // ignore parse errors
      }
      return;
    }

    // ── Chat messages on chatrooms.{chatroomId}.v2 ───────────────────────────
    if (msg.event === "App\\Events\\ChatMessageEvent") {
      let data: ChatMessageData;
      try {
        data = JSON.parse(msg.data) as ChatMessageData;
      } catch {
        return;
      }

      const username = data.sender.username;
      const content = data.content.trim();

      currentChatters.add(username);

      const lower = content.toLowerCase();
      if (lower === "!pts") {
        handleCommand(username, "!pts").catch((err) =>
          logger.warn({ err }, "Failed to handle !pts command"),
        );
      }
    }
  });

  ws.on("close", (code, reason) => {
    const reasonStr = reason.toString();
    if (code === 4001) {
      logger.error(
        { code, reason: reasonStr },
        "Kick bot: wrong Pusher host/key (4001). Set KICK_WS_HOST and/or KICK_PUSHER_KEY env vars with the correct values and restart.",
      );
    } else {
      logger.warn({ code, reason: reasonStr }, "Kick bot WebSocket closed, reconnecting in 5s");
      reconnectTimeout = setTimeout(connect, 5000);
    }
  });

  ws.on("error", (err) => {
    logger.error({ err }, "Kick bot WebSocket error");
  });
}

export async function sendTestMessage(): Promise<{ ok: boolean; message: string }> {
  const log: string[] = [];
  log.push(`IDs: chatroomId=${chatroomId} broadcasterUserId=${broadcasterUserId}`);

  const testMsg = "rekzPoints Bot test!";

  async function probe(token: string, label: string): Promise<boolean> {
    const hdr = { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" };
    // v1
    try {
      const r = await fetch("https://api.kick.com/public/v1/chat", {
        method: "POST", headers: hdr,
        body: JSON.stringify({ broadcaster_user_id: broadcasterUserId, content: testMsg, type: "message" }),
      });
      const b = await r.text();
      log.push(`[${label}] v1: ${r.status} ${b.slice(0, 100)}`);
      if (r.ok) return true;
    } catch (err) { log.push(`[${label}] v1: err ${String(err)}`); }
    // v2
    try {
      const r = await fetch(`https://kick.com/api/v2/messages/send/${chatroomId}`, {
        method: "POST", headers: hdr,
        body: JSON.stringify({ content: testMsg, type: "message" }),
      });
      const b = await r.text();
      log.push(`[${label}] v2: ${r.status} ${b.slice(0, 100)}`);
      if (r.ok) return true;
    } catch (err) { log.push(`[${label}] v2: err ${String(err)}`); }
    return false;
  }

  // 1. Broadcaster token (rekztv's own — always allowed in his channel)
  const broadcasterToken = await getBroadcasterToken();
  if (broadcasterToken) {
    if (await probe(broadcasterToken, "broadcaster")) {
      return { ok: true, message: `Sent via broadcaster token! ${log.join(" | ")}` };
    }
    cachedBroadcasterToken = null;
  } else {
    log.push("[broadcaster] no token — rekztv must log in at rekzrewards.com first");
  }

  // 2. Bot OAuth token
  const botToken = await getBotToken();
  if (botToken) {
    if (await probe(botToken, "bot")) {
      return { ok: true, message: `Sent via bot token! ${log.join(" | ")}` };
    }
    cachedBotToken = null;
  } else {
    log.push("[bot] no token — authorize at /api/auth/kick/bot or paste one");
  }

  return { ok: false, message: log.join(" | ") };
}

export async function startKickBot(): Promise<void> {
  try {
    const info = await fetchChannelInfo();
    chatroomId = info.chatroomId;
    channelId = info.channelId;
    broadcasterUserId = info.broadcasterUserId;
    streamIsLive = info.isLive; // seed from REST API; Pusher events keep it updated
    logger.info(
      { chatroomId, channelId, broadcasterUserId, streamIsLive, channel: CHANNEL_NAME },
      "Kick bot: channel info fetched",
    );

    connect();
    setInterval(awardPoints, INTERVAL_MS);
    setInterval(syncLiveStatus, 2 * 60 * 1000); // re-sync live state every 2 min
    setInterval(() => { cachedBotToken = null; }, TOKEN_REFRESH_MS);

    const token = await getBotToken();
    logger.info(
      {
        channel: CHANNEL_NAME,
        pointsPerInterval: POINTS_PER_INTERVAL,
        intervalMinutes: INTERVAL_MS / 60000,
        chatReplies: !!token,
        streamIsLive,
      },
      "Kick bot started",
    );
  } catch (err) {
    logger.error({ err }, "Failed to start Kick bot — will not retry");
  }
}
