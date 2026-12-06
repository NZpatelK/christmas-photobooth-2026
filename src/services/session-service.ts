import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { customAlphabet } from "nanoid";
import { BoothError } from "@/lib/errors";
import { getAdminClient, PHOTO_BUCKET } from "@/lib/supabase/server";
import { sanitizeDesign } from "@/lib/design";
import { POSE_PACK_IDS } from "@/lib/poses";
import { capAtClosing, DELETE_AFTER_COMPLETE_MS, isClosed, UNFINISHED_LIFETIME_MS } from "@/lib/season";
import {
  PHOTOS_PER_PERSON,
  type BoothMode,
  type PosePackId,
  type CreateSessionInput,
  type Identity,
  type ParticipantView,
  type PhotoView,
  type Role,
  type SessionState,
  type SessionStatus,
} from "@/types/booth";

/*
 * Business logic for photobooth sessions. Route handlers are thin wrappers
 * around these functions. Everything here runs with the service-role key.
 */

const newSessionId = customAlphabet("23456789abcdefghjkmnpqrstuvwxyz", 14);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

interface SessionRow {
  id: string;
  title: string;
  host_note: string | null;
  mode: BoothMode | null;
  pose_pack: PosePackId | null;
  completed_at: string | null;
  status: SessionStatus;
  design: unknown;
  created_at: string;
  expires_at: string;
}
interface ParticipantRow {
  id: string;
  session_id: string;
  role: Role;
  name: string;
  token_hash: string;
  completed_at: string | null;
}
interface PhotoRow {
  participant_id: string;
  slot: number;
  storage_path: string;
  updated_at: string;
}

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const newToken = () => randomBytes(32).toString("hex");

function cleanName(v: unknown, fallback?: string): string {
  const s = typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, 40) : "";
  if (!s && fallback === undefined) throw new BoothError("invalid", "Please tell us your name.");
  return s || (fallback as string);
}

const SESSION_NAMES = [
  "Snowfall Sweethearts",
  "Mistletoe Across the Miles",
  "Twinkle & Tinsel",
  "Cocoa for Two",
  "Starlight Sleigh Ride",
  "Gingerbread Hearts",
  "Northern Lights Hug",
  "Candy Cane Kisses",
];

async function loadSessionRow(sessionId: string): Promise<SessionRow> {
  if (isClosed()) {
    wipeSoon();
    throw new BoothError("closed");
  }
  if (!/^[a-z0-9]{8,32}$/.test(sessionId)) throw new BoothError("not_found");
  const db = getAdminClient();
  const { data, error } = await db.from("sessions").select("*").eq("id", sessionId).maybeSingle();
  if (error) throw new BoothError("network", error.message);
  if (!data) throw new BoothError("not_found");
  const row = data as SessionRow;
  if (new Date(row.expires_at).getTime() < Date.now()) throw new BoothError("expired");
  return row;
}

async function authenticate(sessionId: string, token: unknown): Promise<ParticipantRow> {
  if (typeof token !== "string" || token.length < 32) throw new BoothError("unauthorized");
  const db = getAdminClient();
  const { data, error } = await db
    .from("participants")
    .select("*")
    .eq("session_id", sessionId)
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (error) throw new BoothError("network", error.message);
  if (!data) throw new BoothError("unauthorized");
  return data as ParticipantRow;
}

export async function createSession(input: CreateSessionInput): Promise<Identity> {
  const db = getAdminClient();
  const hostName = cleanName(input.hostName);
  const id = newSessionId();
  const title =
    (typeof input.title === "string" && input.title.trim().slice(0, 60)) ||
    SESSION_NAMES[Math.floor(Math.random() * SESSION_NAMES.length)];
  const hostNote =
    typeof input.hostNote === "string" && input.hostNote.trim()
      ? input.hostNote.trim().slice(0, 280)
      : null;

  if (isClosed()) {
    wipeSoon();
    throw new BoothError("closed");
  }
  const mode: BoothMode = input.mode === "live" || input.mode === "together" ? input.mode : "turns";
  const posePack: PosePackId = POSE_PACK_IDS.includes(input.posePack as PosePackId)
    ? (input.posePack as PosePackId)
    : "sweethearts";
  // unfinished photoshoots last 7 days, and nothing outlives the 31 Dec closing
  const expiresAt = new Date(capAtClosing(Date.now() + UNFINISHED_LIFETIME_MS)).toISOString();

  // housekeeping: actually delete photoshoots older than 30 days
  await purgeExpired().catch((e) => console.error("[booth] purge failed", e));

  const { error: sErr } = await db.from("sessions").insert({
    id,
    title,
    host_note: hostNote,
    mode,
    pose_pack: posePack,
    expires_at: expiresAt,
  });
  if (sErr) throw new BoothError("network", sErr.message);

  const token = newToken();
  const { data, error } = await db
    .from("participants")
    .insert({ session_id: id, role: "host", name: hostName, token_hash: hashToken(token) })
    .select("id")
    .single();
  if (error || !data) throw new BoothError("network", error?.message);
  return { sessionId: id, participantId: data.id, role: "host", name: hostName, token };
}

/** Remove every photo file of a session from storage. */
async function removeSessionFiles(sessionId: string) {
  const db = getAdminClient();
  const paths: string[] = [];
  for (const role of ["host", "guest"] as const) {
    const { data } = await db.storage.from(PHOTO_BUCKET).list(`${sessionId}/${role}`, { limit: 100 });
    data?.forEach((f) => paths.push(`${sessionId}/${role}/${f.name}`));
  }
  if (paths.length) {
    const { error } = await db.storage.from(PHOTO_BUCKET).remove(paths);
    if (error) throw new BoothError("network", error.message);
  }
}

/**
 * Expired photoshoots (24 h after completion, 7 days if unfinished) are
 * removed for real — photos and rows — a few at a time on normal traffic and
 * by the hourly /api/cron/purge job.
 */
export async function purgeExpired(limit = 10): Promise<number> {
  const db = getAdminClient();
  const { data } = await db
    .from("sessions")
    .select("id")
    .lt("expires_at", new Date().toISOString())
    .limit(limit);
  for (const { id } of data ?? []) {
    await removeSessionFiles(id);
    await db.from("sessions").delete().eq("id", id);
  }
  return data?.length ?? 0;
}

/**
 * The closing wipe at midnight on 31 December: every photo file in the bucket
 * and every row, whatever its expiry. Safe to run more than once.
 */
export async function wipeEverything(): Promise<{ files: number; sessions: number }> {
  const db = getAdminClient();
  const bucket = db.storage.from(PHOTO_BUCKET);
  let files = 0;
  for (let round = 0; round < 100; round++) {
    const { data: top, error } = await bucket.list("", { limit: 100 });
    if (error) throw new BoothError("network", error.message);
    const paths: string[] = [];
    for (const entry of top ?? []) {
      if (entry.id) {
        paths.push(entry.name); // a stray file at the top level
        continue;
      }
      for (const role of ["host", "guest"]) {
        const { data } = await bucket.list(`${entry.name}/${role}`, { limit: 100 });
        data?.forEach((f) => paths.push(`${entry.name}/${role}/${f.name}`));
      }
    }
    if (!paths.length) break;
    const { error: rmErr } = await bucket.remove(paths);
    if (rmErr) throw new BoothError("network", rmErr.message);
    files += paths.length;
  }
  const { error: pErr } = await db.from("participants").delete().not("session_id", "is", null);
  if (pErr) throw new BoothError("network", pErr.message);
  const { error: sErr, count } = await db.from("sessions").delete({ count: "exact" }).not("id", "is", null);
  if (sErr) throw new BoothError("network", sErr.message);
  return { files, sessions: count ?? 0 };
}

/**
 * Photo folders whose photoshoot row is already gone — e.g. removed by the
 * hourly clean-up inside Supabase, which can't delete files. Returns how many
 * files were removed.
 */
export async function removeOrphanFiles(): Promise<number> {
  const db = getAdminClient();
  const { data: top, error } = await db.storage.from(PHOTO_BUCKET).list("", { limit: 1000 });
  if (error) throw new BoothError("network", error.message);
  const folders = (top ?? []).filter((e) => !e.id).map((e) => e.name);
  if (!folders.length) return 0;
  const { data: rows, error: rErr } = await db.from("sessions").select("id").in("id", folders);
  if (rErr) throw new BoothError("network", rErr.message);
  const alive = new Set((rows ?? []).map((r) => r.id as string));
  let removed = 0;
  for (const id of folders.filter((f) => !alive.has(f))) {
    const before = await countFiles(id);
    await removeSessionFiles(id);
    removed += before;
  }
  return removed;
}

async function countFiles(sessionId: string) {
  const db = getAdminClient();
  let n = 0;
  for (const role of ["host", "guest"]) {
    const { data } = await db.storage.from(PHOTO_BUCKET).list(`${sessionId}/${role}`, { limit: 100 });
    n += data?.length ?? 0;
  }
  return n;
}

let lastWipe = 0;
/** After closing, any request also triggers the wipe (at most every 2 minutes per server instance). */
function wipeSoon() {
  if (Date.now() - lastWipe < 2 * 60 * 1000) return;
  lastWipe = Date.now();
  void wipeEverything()
    .then((r) => console.info("[booth] closing wipe", r))
    .catch((e) => console.error("[booth] closing wipe failed", e));
}

let lastPurge = 0;
/** Opportunistic clean-up on normal traffic, at most every 10 minutes per server instance. */
function purgeSoon() {
  if (Date.now() - lastPurge < 10 * 60 * 1000) return;
  lastPurge = Date.now();
  void purgeExpired().catch((e) => console.error("[booth] purge failed", e));
}

/** Delete a photoshoot completely. Either participant may do this. */
export async function deleteSession(sessionId: string, token: unknown): Promise<void> {
  if (!/^[a-z0-9]{8,32}$/.test(sessionId)) throw new BoothError("not_found");
  await authenticate(sessionId, token);
  await removeSessionFiles(sessionId);
  const { error } = await getAdminClient().from("sessions").delete().eq("id", sessionId);
  if (error) throw new BoothError("network", error.message);
}

/**
 * Key shared by the two participants of a live session, used to encrypt and
 * authenticate their live-shoot messages end to end. Derived on the server, so
 * it's only handed to someone holding a participant token — not to anyone who
 * merely has the invitation link.
 */
export async function getLiveKey(sessionId: string, token: unknown): Promise<{ key: string }> {
  await loadSessionRow(sessionId);
  await authenticate(sessionId, token);
  const secret = process.env.LIVE_SIGNALING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const key = createHmac("sha256", secret).update(`live-signal:v1:${sessionId}`).digest("base64url");
  return { key };
}

/** Identify the real image type from the file's first bytes, ignoring what the browser claims. */
async function sniffImage(file: File): Promise<"image/jpeg" | "image/png" | "image/webp" | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return "image/png";
  const ascii = String.fromCharCode(...b);
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function getSessionState(sessionId: string): Promise<SessionState> {
  purgeSoon();
  const session = await loadSessionRow(sessionId);
  const db = getAdminClient();
  const [{ data: parts, error: pErr }, { data: photos, error: phErr }] = await Promise.all([
    db.from("participants").select("*").eq("session_id", sessionId),
    db.from("photos").select("participant_id, slot, storage_path, updated_at").eq("session_id", sessionId),
  ]);
  if (pErr || phErr) throw new BoothError("network", (pErr ?? phErr)?.message);

  const photoRows = (photos ?? []) as PhotoRow[];

  const view = (role: Role): ParticipantView | null => {
    const p = (parts as ParticipantRow[] | null)?.find((x) => x.role === role);
    if (!p) return null;
    const slots: (PhotoView | null)[] = Array.from({ length: PHOTOS_PER_PERSON }, () => null);
    for (const ph of photoRows) {
      if (ph.participant_id !== p.id) continue;
      // served through our own API (see readPhoto): never a storage/CDN link,
      // so a deleted photo is gone immediately. `v` busts the browser cache on retakes.
      const v = encodeURIComponent(ph.updated_at);
      slots[ph.slot] = {
        slot: ph.slot,
        key: `${ph.storage_path}@${ph.updated_at}`,
        url: `/api/sessions/${sessionId}/photos/${role}/${ph.slot}?v=${v}`,
      };
    }
    return { id: p.id, role, name: p.name, completed: Boolean(p.completed_at), photos: slots };
  };

  return {
    id: session.id,
    title: session.title,
    hostNote: session.host_note,
    mode: session.mode === "live" || session.mode === "together" ? session.mode : "turns",
    posePack: POSE_PACK_IDS.includes(session.pose_pack as PosePackId) ? (session.pose_pack as PosePackId) : "sweethearts",
    completedAt: session.completed_at,
    status: session.status,
    createdAt: session.created_at,
    expiresAt: session.expires_at,
    design: sanitizeDesign(session.design),
    host: view("host"),
    guest: view("guest"),
  };
}

/**
 * One photo's bytes. Same access rule as the session itself: the unguessable
 * session id from the invitation. The bucket stays private; this is the only
 * way to read a photo.
 */
export async function readPhoto(
  sessionId: string,
  role: string,
  slotParam: string,
): Promise<{ body: Blob; type: string }> {
  const slot = Number(slotParam);
  if ((role !== "host" && role !== "guest") || !/^[0-3]$/.test(slotParam)) throw new BoothError("not_found");
  await loadSessionRow(sessionId);
  const db = getAdminClient();
  const { data: p } = await db.from("participants").select("id").eq("session_id", sessionId).eq("role", role).maybeSingle();
  if (!p) throw new BoothError("not_found");
  const { data: ph } = await db
    .from("photos")
    .select("storage_path")
    .eq("participant_id", p.id)
    .eq("slot", slot)
    .maybeSingle();
  if (!ph) throw new BoothError("not_found");
  const { data, error } = await db.storage.from(PHOTO_BUCKET).download(ph.storage_path);
  if (error || !data) throw new BoothError("not_found");
  const path = ph.storage_path as string;
  const type = path.endsWith(".png") ? "image/png" : path.endsWith(".webp") ? "image/webp" : "image/jpeg";
  return { body: data, type };
}

export async function joinSession(sessionId: string, name: unknown): Promise<Identity> {
  const session = await loadSessionRow(sessionId);
  const guestName = cleanName(name);
  const db = getAdminClient();

  const { data: host } = await db
    .from("participants")
    .select("completed_at")
    .eq("session_id", sessionId)
    .eq("role", "host")
    .maybeSingle();
  // in a live session both people shoot together, so B can join straight away
  if (session.mode === "together") {
    throw new BoothError("invalid", "This photoshoot is just for the people in the room — there's no one to invite.");
  }
  if (session.mode !== "live" && !host?.completed_at) {
    throw new BoothError("incomplete", "Your partner hasn't finished their photos yet.");
  }

  const token = newToken();
  const { data, error } = await db
    .from("participants")
    .insert({ session_id: sessionId, role: "guest", name: guestName, token_hash: hashToken(token) })
    .select("id")
    .single();
  // unique (session_id, role) violation → someone already joined
  if (error?.code === "23505") throw new BoothError("slot_taken");
  if (error || !data) throw new BoothError("network", error?.message);

  if (session.status === "waiting_guest" || session.mode === "live") {
    await db.from("sessions").update({ status: "guest_shooting" }).eq("id", sessionId);
  }
  return { sessionId, participantId: data.id, role: "guest", name: guestName, token };
}

export async function uploadPhoto(
  sessionId: string,
  token: unknown,
  slot: number,
  file: File,
): Promise<void> {
  await loadSessionRow(sessionId);
  const me = await authenticate(sessionId, token);
  if (!Number.isInteger(slot) || slot < 0 || slot >= PHOTOS_PER_PERSON) throw new BoothError("invalid");
  const type = file.size <= MAX_PHOTO_BYTES ? await sniffImage(file) : null;
  if (!type) throw new BoothError("invalid", "Photos must be JPEG, PNG or WebP and under 5 MB.");
  const db = getAdminClient();
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const path = `${sessionId}/${me.role}/${slot}.${ext}`;
  const { error: upErr } = await db.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { upsert: true, contentType: type, cacheControl: "0" });
  if (upErr) throw new BoothError("upload_failed", upErr.message);

  const { error } = await db.from("photos").upsert(
    {
      session_id: sessionId,
      participant_id: me.id,
      slot,
      storage_path: path,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "participant_id,slot" },
  );
  if (error) throw new BoothError("upload_failed", error.message);
}

export async function completeHalf(sessionId: string, token: unknown): Promise<void> {
  const session = await loadSessionRow(sessionId);
  const me = await authenticate(sessionId, token);
  const db = getAdminClient();
  const { count, error } = await db
    .from("photos")
    .select("slot", { count: "exact", head: true })
    .eq("participant_id", me.id);
  if (error) throw new BoothError("network", error.message);
  if ((count ?? 0) < PHOTOS_PER_PERSON) throw new BoothError("incomplete", "Please take all four photos first.");

  if (!me.completed_at) {
    await db.from("participants").update({ completed_at: new Date().toISOString() }).eq("id", me.id);
  }
  // status follows both halves, whichever order they finish in (live sessions finish together)
  const { data: parts } = await db.from("participants").select("role, completed_at").eq("session_id", sessionId);
  const done = (role: Role) => role === me.role || Boolean(parts?.find((p) => p.role === role)?.completed_at);
  const hasGuest = Boolean(parts?.some((p) => p.role === "guest"));
  const hostDone = done("host");
  // a same-room shoot has only one participant
  const guestDone = session.mode === "together" || (hasGuest && done("guest"));
  const next: SessionStatus =
    hostDone && guestDone ? "ready" : hasGuest ? "guest_shooting" : hostDone ? "waiting_guest" : "waiting_host";
  const update: Record<string, string> = {};
  if (next !== session.status) update.status = next;
  if (next === "ready" && !session.completed_at) {
    // the promise shown to people: everything is deleted 24 hours after completion
    const now = Date.now();
    update.completed_at = new Date(now).toISOString();
    update.expires_at = new Date(capAtClosing(now + DELETE_AFTER_COMPLETE_MS)).toISOString();
  }
  if (Object.keys(update).length) {
    let q = db.from("sessions").update(update).eq("id", sessionId);
    // in a live shoot both people finish at once: a slower write must never undo "ready"
    if (next !== "ready") q = q.neq("status", "ready");
    await q;
  }
}

export async function saveDesign(sessionId: string, token: unknown, design: unknown): Promise<void> {
  await loadSessionRow(sessionId);
  await authenticate(sessionId, token);
  const clean = sanitizeDesign(design);
  if (!clean) throw new BoothError("invalid");
  const { error } = await getAdminClient().from("sessions").update({ design: clean }).eq("id", sessionId);
  if (error) throw new BoothError("network", error.message);
}
