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
let botUserId: number | null = null;
let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
const currentChatters = new Set<string>();
let cachedBotToken: string | null = null;
let lastChatMessageAt: number | null = null; // ms timestamp of most recent chat msg

async function getBotUserId(): Promise<number | null> {
  if (botUserId) return botUserId;
  const envId = process.env.KICK_BOT_USER_ID;
  if (envId) { botUserId = Number(envId); return botUserId; }
  try {
    const rows = await db.select().from(settingsTable).where(eq(settingsTable.key, "kick_bot_user_id"));
    if (rows[0]?.value) { botUserId = Number(rows[0].value); return botUserId; }
  } catch { /* ignore */ }
  return null;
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

async function fetchChannelInfo(): Promise<{ chatroomId: number; userId: number | null }> {
  const envChatroomId = process.env.KICK_CHATROOM_ID;
  const envUserId = process.env.KICK_BROADCASTER_USER_ID;
  if (envChatroomId && envUserId) {
    return { chatroomId: Number(envChatroomId), userId: Number(envUserId) };
  }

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
      };
      logger.info({ data: JSON.stringify(data).slice(0, 300) }, "Channel API response (truncated)");
      const roomId = data.chatroom?.id;
      if (!roomId) continue;
      const userId = data.user_id ?? data.user?.id ?? data.id ?? null;
      return { chatroomId: roomId, userId: userId ?? null };
    } catch {
      continue;
    }
  }

  throw new Error("Could not fetch chatroom ID. Set KICK_CHATROOM_ID env var to bypass.");
}

async function sendChatMessage(message: string): Promise<void> {
  const token = await getBotToken();
  if (!token || !chatroomId) return;

  const userId = await getBotUserId();
  logger.info({ userId, chatroomId }, "sendChatMessage: resolved IDs");

  const attempts: Array<{ url: string; body: string }> = [];

  // v1 public API requires broadcaster_user_id (the channel owner's user ID)
  if (userId) {
    attempts.push({
      url: "https://api.kick.com/public/v1/chat",
      body: JSON.stringify({ broadcaster_user_id: userId, content: message, type: "message" }),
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

async function isStreamerLive(): Promise<boolean> {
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
      const data = (await res.json()) as Record<string, unknown>;
      const ls = data.livestream ?? data.live_stream;
      if (ls && typeof ls === "object") return true;
      if (data.is_live === true) return true;
      if (ls === null || data.is_live === false) return false;
    } catch {
      continue;
    }
  }
  return false;
}

async function awardPoints(): Promise<void> {
  if (currentChatters.size === 0) return;

  // Primary: recent chat activity (most reliable — REST API often lags)
  const CHAT_LIVE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
  const recentChat = lastChatMessageAt !== null && Date.now() - lastChatMessageAt < CHAT_LIVE_WINDOW_MS;

  // Secondary: REST API check (only used if no recent chat)
  const live = recentChat || await isStreamerLive();

  if (!live) {
    logger.info("Streamer offline — skipping point award this interval");
    currentChatters.clear();
    return;
  }

  logger.info({ recentChat, lastChatMessageAt }, "Streamer live — awarding points");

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
    ws!.send(
      JSON.stringify({
        event: "pusher:subscribe",
        data: { auth: "", channel: `chatrooms.${chatroomId}.v2` },
      }),
    );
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
      logger.info({ channel: `chatrooms.${chatroomId}.v2` }, "Subscribed to Kick chatroom");
      return;
    }

    if (msg.event === "App\\Events\\ChatMessageEvent") {
      let data: ChatMessageData;
      try {
        data = JSON.parse(msg.data) as ChatMessageData;
      } catch {
        return;
      }

      const username = data.sender.username;
      const content = data.content.trim();

      lastChatMessageAt = Date.now();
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

export async function startKickBot(): Promise<void> {
  try {
    const info = await fetchChannelInfo();
    chatroomId = info.chatroomId;
    if (info.userId) botUserId = info.userId;
    logger.info({ chatroomId, botUserId, channel: CHANNEL_NAME }, "Kick bot: channel info fetched");

    connect();
    setInterval(awardPoints, INTERVAL_MS);
    setInterval(() => { cachedBotToken = null; }, TOKEN_REFRESH_MS);

    const token = await getBotToken();
    logger.info(
      {
        channel: CHANNEL_NAME,
        pointsPerInterval: POINTS_PER_INTERVAL,
        intervalMinutes: INTERVAL_MS / 60000,
        chatReplies: !!token,
      },
      "Kick bot started",
    );
  } catch (err) {
    logger.error({ err }, "Failed to start Kick bot — will not retry");
  }
}
