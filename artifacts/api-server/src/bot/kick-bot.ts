import WebSocket from "ws";
import { db } from "@workspace/db";
import { viewerPointsTable, giveawayEntriesTable, settingsTable } from "@workspace/db/schema";
import { sql, eq, and, isNull } from "drizzle-orm";
import { logger } from "../lib/logger";

const PUSHER_KEY = process.env.KICK_PUSHER_KEY ?? "32cbd69e4b950bf97679";
const PUSHER_HOST = process.env.KICK_WS_HOST ?? "ws-us2.pusher.com";

function pusherUrl(): string {
  return `wss://${PUSHER_HOST}/app/${PUSHER_KEY}?protocol=7&client=js&version=8.5.0&flash=false`;
}
const CHANNEL_NAME = process.env.KICK_CHANNEL ?? "rekztv";
const POINTS_PER_INTERVAL = 5;
const INTERVAL_MS = 5 * 60 * 1000;

let chatroomId: number | null = null;
let channelId: number | null = null;
let streamIsLive = false;
let ws: WebSocket | null = null;
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
const currentChatters = new Set<string>();

let activeGiveaway: { id: number; keyword: string } | null = null;

export function setActiveGiveaway(g: { id: number; keyword: string } | null): void {
  activeGiveaway = g;
}

// ── Profile pic cache (username → URL) ───────────────────────────────────────
const profilePicCache = new Map<string, string | null>();

async function fetchProfilePic(username: string): Promise<string | null> {
  if (profilePicCache.has(username)) return profilePicCache.get(username)!;
  try {
    const res = await fetch(`https://kick.com/api/v2/channels/${encodeURIComponent(username)}`, {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json", Referer: "https://kick.com/", Origin: "https://kick.com" },
    });
    if (!res.ok) { profilePicCache.set(username, null); return null; }
    const json = await res.json() as { user?: { profile_pic?: string } };
    const pic = json?.user?.profile_pic ?? null;
    profilePicCache.set(username, pic);
    return pic;
  } catch {
    profilePicCache.set(username, null);
    return null;
  }
}

// ── Rolling chat message buffer (last 500 messages) ───────────────────────────
interface ChatRecord {
  username: string;
  content: string;
  timestamp: number; // ms since epoch
}
const MAX_BUFFER = 500;
const chatBuffer: ChatRecord[] = [];
const chatPointCooldowns = new Map<string, number>();
const ptsCmdCooldowns = new Map<string, number>();

async function sendChatMessage(content: string): Promise<void> {
  try {
    const [tokenRow, userIdRow] = await Promise.all([
      db.select().from(settingsTable).where(eq(settingsTable.key, "kick_bot_token")).limit(1),
      db.select().from(settingsTable).where(eq(settingsTable.key, "kick_bot_user_id")).limit(1),
    ]);
    const token = tokenRow[0]?.value;
    const botUserId = userIdRow[0]?.value ? Number(userIdRow[0].value) : null;
    if (!token || !chatroomId) {
      logger.warn({ hasToken: !!token, chatroomId }, "sendChatMessage: missing bot token or chatroomId");
      return;
    }
    const body: Record<string, unknown> = { chatroom_id: chatroomId, content, type: "bot" };
    if (botUserId) body.broadcaster_user_id = botUserId;
    const res = await fetch("https://api.kick.com/public/v1/chat", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      logger.warn({ status: res.status, body: text.slice(0, 300) }, "sendChatMessage: Kick API error");
    }
  } catch (err) {
    logger.warn({ err }, "sendChatMessage: failed");
  }
}

export function getWinnerMessages(username: string, since: number): ChatRecord[] {
  return chatBuffer.filter(
    (m) => m.username.toLowerCase() === username.toLowerCase() && m.timestamp > since,
  );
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
  sender: { username: string; id: number; profile_pic?: string };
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
      const profilePic = data.sender.profile_pic ?? null;

      currentChatters.add(username);

      // Push into rolling buffer
      chatBuffer.push({ username, content, timestamp: Date.now() });
      if (chatBuffer.length > MAX_BUFFER) chatBuffer.shift();

      // +1 point per chat message (10-second cooldown per user)
      const now = Date.now();
      const lastEarned = chatPointCooldowns.get(username) ?? 0;
      if (now - lastEarned >= 10_000) {
        chatPointCooldowns.set(username, now);
        db.insert(viewerPointsTable)
          .values({ username, points: 1, lastSeenAt: new Date() })
          .onConflictDoUpdate({
            target: viewerPointsTable.username,
            set: { points: sql`${viewerPointsTable.points} + 1`, lastSeenAt: new Date() },
          })
          .catch((err) => logger.warn({ err }, "Failed to award chat message point"));
      }

      // !pts command — reply with the user's current points (30-second cooldown per user)
      if (content.trim().toLowerCase() === "!pts") {
        const cmdNow = Date.now();
        if ((cmdNow - (ptsCmdCooldowns.get(username) ?? 0)) >= 30_000) {
          ptsCmdCooldowns.set(username, cmdNow);
          (async () => {
            const [row] = await db
              .select({ points: viewerPointsTable.points })
              .from(viewerPointsTable)
              .where(eq(viewerPointsTable.username, username))
              .limit(1);
            const pts = row?.points ?? 0;
            await sendChatMessage(`@${username} you have ${pts} point${pts === 1 ? "" : "s"} rekzPoints`);
          })().catch((err) => logger.warn({ err }, "!pts command failed"));
        }
      }

      if (activeGiveaway && content.toLowerCase() === activeGiveaway.keyword) {
        const giveawayId = activeGiveaway.id;
        (async () => {
          // Only block if they have an active (un-won) entry in the pool
          const [active] = await db
            .select()
            .from(giveawayEntriesTable)
            .where(
              and(
                eq(giveawayEntriesTable.giveawayId, giveawayId),
                eq(giveawayEntriesTable.username, username),
                isNull(giveawayEntriesTable.wonAt),
              ),
            )
            .limit(1);
          if (!active) {
            await db.insert(giveawayEntriesTable).values({ giveawayId, username, profilePic: null });
            // Fetch profile pic in background and back-fill the row
            fetchProfilePic(username).then((pic) => {
              if (!pic) return;
              db.update(giveawayEntriesTable)
                .set({ profilePic: pic })
                .where(and(eq(giveawayEntriesTable.giveawayId, giveawayId), eq(giveawayEntriesTable.username, username)))
                .catch(() => {});
            }).catch(() => {});
          } else if (!active.profilePic) {
            // Already entered but pic was never saved — try to back-fill
            fetchProfilePic(username).then((pic) => {
              if (!pic) return;
              db.update(giveawayEntriesTable)
                .set({ profilePic: pic })
                .where(and(eq(giveawayEntriesTable.giveawayId, giveawayId), eq(giveawayEntriesTable.username, username)))
                .catch(() => {});
            }).catch(() => {});
          }
        })().catch((err) => logger.warn({ err }, "Failed to record giveaway entry"));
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
    channelId = info.channelId;
    streamIsLive = info.isLive;
    logger.info(
      { chatroomId, channelId, streamIsLive, channel: CHANNEL_NAME },
      "Kick bot: channel info fetched",
    );

    connect();
    setInterval(awardPoints, INTERVAL_MS);
    setInterval(syncLiveStatus, 2 * 60 * 1000);

    logger.info(
      { channel: CHANNEL_NAME, pointsPerInterval: POINTS_PER_INTERVAL, intervalMinutes: INTERVAL_MS / 60000, streamIsLive },
      "Kick bot started",
    );
  } catch (err) {
    logger.error({ err }, "Failed to start Kick bot — will not retry");
  }
}
