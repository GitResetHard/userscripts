import { config } from "../config";
import type { AllRoomsResult, LoadProgress, Room } from "../types";
import { warn } from "../utils/log";
import { markOwnRequest } from "./roomlist-source";

interface Page {
  rooms: Room[];
  total: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function parseRoom(value: unknown): Room | null {
  if (!isRecord(value)) return null;
  const username = str(value.username);
  const numUsers = num(value.num_users);
  if (!username || numUsers === null) return null;
  return {
    username,
    numUsers,
    numFollowers: num(value.num_followers) ?? -1,
    img: str(value.img),
    age: num(value.display_age),
    location: str(value.location),
    subject: str(value.room_subject),
    startTimestamp: num(value.start_timestamp),
    isNew: value.is_new === true,
  };
}

/** Parses a room-list API response; throws on an unexpected shape. */
export function parseRoomList(data: unknown): Room[] {
  return parsePage(data).rooms;
}

function parsePage(data: unknown): Page {
  if (!isRecord(data) || !Array.isArray(data.rooms)) {
    throw new Error("Unexpected room-list response");
  }
  const rooms: Room[] = [];
  for (const raw of data.rooms) {
    const room = parseRoom(raw);
    if (room) rooms.push(room);
  }
  return { rooms, total: num(data.total_count) ?? rooms.length };
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

async function fetchPage(
  params: URLSearchParams,
  offset: number,
  signal: AbortSignal,
): Promise<Page> {
  const query = new URLSearchParams(params);
  query.set("limit", String(config.api.pageSize));
  query.set("offset", String(offset));
  return fetchUrl(`${config.api.roomListPath}?${query.toString()}`, signal);
}

/** Fetches one room-list URL (marked as our own request), retrying 429/5xx. */
async function fetchUrl(url: string, signal: AbortSignal): Promise<Page> {
  for (let attempt = 0; ; attempt++) {
    let retryable = true;
    let error: unknown;
    try {
      const res = await fetch(markOwnRequest(url), {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        signal,
      });
      if (res.ok) return parsePage(await res.json());
      retryable = res.status === 429 || res.status >= 500;
      error = new Error(`HTTP ${res.status}`);
    } catch (err) {
      if (signal.aborted) throw err;
      error = err;
    }
    if (!retryable || attempt >= config.api.maxRetries) throw error;
    await sleep(config.api.retryBaseMs * 2 ** attempt, signal);
  }
}

/** Fetches the rooms of one exact room-list request, e.g. the page on screen. */
export async function fetchRoomsAt(
  url: string,
  signal: AbortSignal,
): Promise<Room[]> {
  return (await fetchUrl(url, signal)).rooms;
}

/**
 * Fetches every page of the room list for `params`, de-duplicates rooms (promoted
 * rooms repeat on every page, and the list shifts while it is read) and sorts them
 * by viewers, most first. Pages that still fail after retries are skipped and counted.
 */
export async function fetchAllRooms(
  params: URLSearchParams,
  signal: AbortSignal,
  onProgress: (progress: LoadProgress) => void,
): Promise<AllRoomsResult> {
  const byName = new Map<string, Room>();
  const merge = (rooms: Room[]): void => {
    for (const room of rooms) {
      const seen = byName.get(room.username);
      if (!seen || room.numUsers > seen.numUsers)
        byName.set(room.username, room);
    }
  };

  const first = await fetchPage(params, 0, signal);
  merge(first.rooms);

  const offsets: number[] = [];
  for (
    let offset = config.api.pageSize;
    offset < first.total;
    offset += config.api.pageSize
  ) {
    offsets.push(offset);
  }
  const pagesTotal = offsets.length + 1;
  let pagesDone = 1;
  let failedPages = 0;
  onProgress({ pagesDone, pagesTotal, rooms: byName.size });

  let next = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      const offset = offsets[next++];
      if (offset === undefined) return;
      try {
        merge((await fetchPage(params, offset, signal)).rooms);
      } catch (err) {
        if (signal.aborted) throw err;
        failedPages++;
        warn(`page at offset ${offset} failed:`, err);
      }
      pagesDone++;
      onProgress({ pagesDone, pagesTotal, rooms: byName.size });
    }
  };
  const workers = Math.min(config.api.concurrency, offsets.length);
  await Promise.all(Array.from({ length: workers }, worker));

  const rooms = [...byName.values()].sort(
    (a, b) => b.numUsers - a.numUsers || a.username.localeCompare(b.username),
  );
  return { rooms, total: first.total, failedPages };
}
