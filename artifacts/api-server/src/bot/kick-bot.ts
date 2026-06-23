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

// (no longer needed — broadcasterUserId is set at startup from fetchChannelInfo)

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

async function sendChatMessage(message: string): Promise<void> {
  const token = await getBotToken();
  if (!token || !chatroomId) return;

  // broadcasterUserId is rekztv's user ID — required by the v1 chat API
  logger.info({ broadcasterUserId, chatroomId }, "sendChatMessage: resolved IDs");

  const attempts: Array<{ url: string; body: string }> = [];

  // v1 public API requires broadcaster_user_id (the channel owner's Kick user ID)
  if (broadcasterUserId) {
    attempts.push({
      url: "https://api.kick.com/public/v1/chat",
      body: JSON.stringify({ broadcaster_user_id: broadcasterUserId, content: message, type: "message" }),
    });
  } else {
    logger.warn("sendChatMessage: no broadcaster_user_id — skipping v1 attempt");
  }

  // v2 fallback
  attempts.push({
    url: `https://kick.com/api/v2/messages/send/${chatroomId}`,
    body: JSON.stringify({ content: message, type: "message" }),
  });

  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: attempt.body,
      });
      if (res.ok) {
        logger.info({ url: attempt.url }, "Chat message sent");
        return;
      }
      const body = await res.text();
      logger.warn({ status: res.status, body, url: attempt.url }, "Chat message attempt failed");
      if (res.status === 401) {
        cachedBotToken = null;
        logger.warn("Bot token expired — re-authorize at /api/auth/kick/bot");
        return;
      }
    } catch (err) {
      logger.warn({ err, url: attempt.url }, "Error sending chat message");
    }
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
  const token = await getBotToken();
  if (!token) return { ok: false, message: "No bot token — authorize at /api/auth/kick/bot or paste a token in the admin panel" };
  if (!chatroomId || !broadcasterUserId) return { ok: false, message: "Bot not fully initialized (chatroomId or broadcasterUserId missing)" };

  const testMsg = "rekzPoints Bot test — !pts is working!";

  // Try v1
  try {
    const r1 = await fetch("https://api.kick.com/public/v1/chat", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ broadcaster_user_id: broadcasterUserId, content: testMsg, type: "message" }),
    });
    if (r1.ok) return { ok: true, message: "Test message sent via v1 API" };
    const b1 = await r1.text();
    logger.warn({ status: r1.status, body: b1 }, "Test: v1 failed, trying v2");

    // Try v2
    const r2 = await fetch(`https://kick.com/api/v2/messages/send/${chatroomId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ content: testMsg, type: "message" }),
    });
    if (r2.ok) return { ok: true, message: "Test message sent via v2 API" };
    const b2 = await r2.text();
    return { ok: false, message: `v1: ${r1.status} ${b1} | v2: ${r2.status} ${b2}` };
  } catch (err) {
    return { ok: false, message: String(err) };
  }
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
