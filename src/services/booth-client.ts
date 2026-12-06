"use client";

import { BoothError, type BoothErrorCode } from "@/lib/errors";
import { getBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser";
import { POSE_PACK_IDS } from "@/lib/poses";
import { capAtClosing, DELETE_AFTER_COMPLETE_MS, isClosed, UNFINISHED_LIFETIME_MS } from "@/lib/season";
import {
  PHOTOS_PER_PERSON,
  type CreateSessionInput,
  type BoothMode,
  type Identity,
  type PosePackId,
  type ParticipantView,
  type Role,
  type SessionState,
  type StripDesign,
} from "@/types/booth";

export interface BoothClient {
  /** "supabase" = real cross-device; "local" = demo inside one browser only. */
  readonly mode: "supabase" | "local";
  createSession(input: CreateSessionInput): Promise<Identity>;
  getSession(sessionId: string): Promise<SessionState>;
  joinSession(sessionId: string, name: string): Promise<Identity>;
  uploadPhoto(identity: Identity, slot: number, photo: Blob): Promise<void>;
  completeHalf(identity: Identity): Promise<void>;
  saveDesign(identity: Identity, design: StripDesign): Promise<void>;
  /** Permanently delete the photoshoot and every photo in it. */
  deleteSession(identity: Identity): Promise<void>;
  /**
   * Key that end-to-end encrypts live-shoot messages between the two
   * participants. null in demo mode (messages never leave this browser).
   */
  getLiveKey(identity: Identity): Promise<string | null>;
  /** Calls onChange whenever the other participant changes something. */
  subscribe(sessionId: string, onChange: () => void): () => void;
  /** Tell the other participant something changed. */
  notify(sessionId: string): void;
}

/* ------------------------------------------------------------------ */
/* Supabase-backed client: data via our API routes, pings via Realtime */
/* ------------------------------------------------------------------ */

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, cache: "no-store" });
  } catch {
    throw new BoothError("network");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const code = (body?.error?.code as BoothErrorCode) ?? "unknown";
    throw new BoothError(code, body?.error?.message);
  }
  return body as T;
}

class SupabaseBoothClient implements BoothClient {
  readonly mode = "supabase" as const;
  private channels = new Map<string, ReturnType<NonNullable<ReturnType<typeof getBrowserClient>>["channel"]>>();

  createSession(input: CreateSessionInput) {
    return api<Identity>("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
  }

  getSession(sessionId: string) {
    return api<SessionState>(`/api/sessions/${encodeURIComponent(sessionId)}`);
  }

  joinSession(sessionId: string, name: string) {
    return api<Identity>(`/api/sessions/${encodeURIComponent(sessionId)}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
  }

  async uploadPhoto(identity: Identity, slot: number, photo: Blob) {
    const form = new FormData();
    form.set("slot", String(slot));
    form.set("photo", new File([photo], `photo-${slot}.jpg`, { type: photo.type || "image/jpeg" }));
    try {
      await api(`/api/sessions/${identity.sessionId}/photos`, {
        method: "POST",
        headers: { "x-booth-token": identity.token },
        body: form,
      });
    } catch (e) {
      if (e instanceof BoothError && e.code === "network") throw new BoothError("upload_failed");
      throw e;
    }
  }

  async completeHalf(identity: Identity) {
    await api(`/api/sessions/${identity.sessionId}/complete`, {
      method: "POST",
      headers: { "x-booth-token": identity.token },
    });
  }

  async saveDesign(identity: Identity, design: StripDesign) {
    await api(`/api/sessions/${identity.sessionId}/design`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", "x-booth-token": identity.token },
      body: JSON.stringify({ design }),
    });
  }

  async deleteSession(identity: Identity) {
    await api(`/api/sessions/${identity.sessionId}`, {
      method: "DELETE",
      headers: { "x-booth-token": identity.token },
    });
  }

  async getLiveKey(identity: Identity) {
    const { key } = await api<{ key: string }>(`/api/sessions/${identity.sessionId}/live-key`, {
      method: "POST",
      headers: { "x-booth-token": identity.token },
    });
    return key;
  }

  subscribe(sessionId: string, onChange: () => void) {
    const sb = getBrowserClient();
    if (!sb) return () => {};
    const channel = sb
      .channel(`booth:${sessionId}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "changed" }, () => onChange())
      .subscribe();
    this.channels.set(sessionId, channel);
    return () => {
      this.channels.delete(sessionId);
      sb.removeChannel(channel);
    };
  }

  notify(sessionId: string) {
    const ch = this.channels.get(sessionId);
    // payload carries no data — receivers refetch through the API
    ch?.send({ type: "broadcast", event: "changed", payload: { at: Date.now() } }).catch(() => {});
  }
}

/* ------------------------------------------------------------------ */
/* Local demo client: one browser only (tabs sync via BroadcastChannel) */
/* ------------------------------------------------------------------ */

interface LocalParticipant {
  id: string;
  role: Role;
  name: string;
  token: string;
  completed: boolean;
  photos: (string | null)[]; // data URLs
  photoKeys: (string | null)[];
}
interface LocalSession {
  id: string;
  title: string;
  hostNote: string | null;
  mode?: BoothMode;
  posePack?: PosePackId;
  completedAt?: string | null;
  createdAt: string;
  expiresAt: string;
  design: StripDesign | null;
  host: LocalParticipant | null;
  guest: LocalParticipant | null;
}

const LS_PREFIX = "xmas-booth:demo:";
const rid = (n = 14) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "23456789abcdefghjkmnpqrstuvwxyz"[b % 31]).join("");

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

class LocalBoothClient implements BoothClient {
  readonly mode = "local" as const;
  private bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("xmas-booth-demo") : null;

  private read(id: string): LocalSession {
    if (isClosed()) throw new BoothError("closed");
    const raw = localStorage.getItem(LS_PREFIX + id);
    if (!raw) throw new BoothError("not_found");
    const s = JSON.parse(raw) as LocalSession;
    if (new Date(s.expiresAt).getTime() < Date.now()) throw new BoothError("expired");
    return s;
  }
  private write(s: LocalSession) {
    try {
      localStorage.setItem(LS_PREFIX + s.id, JSON.stringify(s));
    } catch {
      throw new BoothError("upload_failed", "This browser's demo storage is full. Connect Supabase for real sessions.");
    }
    this.bc?.postMessage(s.id);
  }
  /**
   * Read-modify-write under a cross-tab lock. In a live shoot both tabs save
   * a photo at the same instant; without the lock one write would overwrite
   * the other.
   */
  private async mutate<T>(id: string, fn: (s: LocalSession) => T): Promise<T> {
    const run = () => {
      const s = this.read(id);
      const out = fn(s);
      this.write(s);
      return out;
    };
    if (typeof navigator !== "undefined" && navigator.locks) {
      return navigator.locks.request(`${LS_PREFIX}lock:${id}`, run);
    }
    return run();
  }
  private auth(s: LocalSession, identity: Identity): LocalParticipant {
    const p = s[identity.role];
    if (!p || p.token !== identity.token) throw new BoothError("unauthorized");
    return p;
  }
  private newParticipant(role: Role, name: string): LocalParticipant {
    return {
      id: rid(10),
      role,
      name,
      token: rid(40),
      completed: false,
      photos: Array(PHOTOS_PER_PERSON).fill(null),
      photoKeys: Array(PHOTOS_PER_PERSON).fill(null),
    };
  }

  async createSession(input: CreateSessionInput) {
    if (isClosed()) throw new BoothError("closed");
    const name = input.hostName?.trim().slice(0, 40);
    if (!name) throw new BoothError("invalid", "Please tell us your name.");
    // demo storage is small (~5 MB): keep only the newest demo session
    Object.keys(localStorage)
      .filter((k) => k.startsWith(LS_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
    const now = new Date();
    const host = this.newParticipant("host", name);
    const s: LocalSession = {
      id: rid(),
      title: input.title?.trim() || "Snowfall Sweethearts",
      hostNote: input.hostNote?.trim() || null,
      mode: input.mode === "live" || input.mode === "together" ? input.mode : "turns",
      posePack: POSE_PACK_IDS.includes(input.posePack as PosePackId) ? input.posePack : "sweethearts",
      completedAt: null,
      createdAt: now.toISOString(),
      expiresAt: new Date(capAtClosing(now.getTime() + UNFINISHED_LIFETIME_MS)).toISOString(),
      design: null,
      host,
      guest: null,
    };
    this.write(s);
    return { sessionId: s.id, participantId: host.id, role: "host" as const, name, token: host.token };
  }

  async getSession(id: string): Promise<SessionState> {
    const s = this.read(id);
    const view = (p: LocalParticipant | null): ParticipantView | null =>
      p && {
        id: p.id,
        role: p.role,
        name: p.name,
        completed: p.completed,
        photos: p.photos.map((url, slot) => (url ? { slot, url, key: p.photoKeys[slot] ?? String(slot) } : null)),
      };
    const status =
      s.host?.completed && (s.mode === "together" || s.guest?.completed)
        ? "ready"
        : s.guest
          ? "guest_shooting"
          : s.host?.completed
            ? "waiting_guest"
            : "waiting_host";
    return {
      id: s.id,
      title: s.title,
      hostNote: s.hostNote,
      mode: s.mode ?? "turns",
      posePack: s.posePack ?? "sweethearts",
      completedAt: s.completedAt ?? null,
      status,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      design: s.design,
      host: view(s.host),
      guest: view(s.guest),
    };
  }

  async joinSession(id: string, name: string) {
    const clean = name.trim().slice(0, 40);
    if (!clean) throw new BoothError("invalid", "Please tell us your name.");
    return this.mutate(id, (s) => {
      if (s.mode === "together") {
        throw new BoothError("invalid", "This photoshoot is just for the people in the room — there's no one to invite.");
      }
      if (s.mode !== "live" && !s.host?.completed) {
        throw new BoothError("incomplete", "Your partner hasn't finished their photos yet.");
      }
      if (s.guest) throw new BoothError("slot_taken");
      const guest = (s.guest = this.newParticipant("guest", clean));
      return { sessionId: id, participantId: guest.id, role: "guest" as const, name: clean, token: guest.token };
    });
  }

  async uploadPhoto(identity: Identity, slot: number, photo: Blob) {
    const dataUrl = await blobToDataUrl(photo); // before the lock: it's async
    await this.mutate(identity.sessionId, (s) => {
      const p = this.auth(s, identity);
      p.photos[slot] = dataUrl;
      p.photoKeys[slot] = `${slot}@${Date.now()}`;
    });
  }

  async completeHalf(identity: Identity) {
    await this.mutate(identity.sessionId, (s) => {
      const p = this.auth(s, identity);
      if (p.photos.some((x) => !x)) throw new BoothError("incomplete", "Please take all four photos first.");
      p.completed = true;
      const done = s.host?.completed && (s.mode === "together" || s.guest?.completed);
      if (done && !s.completedAt) {
        s.completedAt = new Date().toISOString();
        s.expiresAt = new Date(capAtClosing(Date.now() + DELETE_AFTER_COMPLETE_MS)).toISOString();
      }
    });
  }

  async saveDesign(identity: Identity, design: StripDesign) {
    await this.mutate(identity.sessionId, (s) => {
      this.auth(s, identity);
      s.design = design;
    });
  }

  async deleteSession(identity: Identity) {
    const s = this.read(identity.sessionId);
    this.auth(s, identity);
    localStorage.removeItem(LS_PREFIX + identity.sessionId);
    this.bc?.postMessage(identity.sessionId);
  }

  async getLiveKey() {
    return null;
  }

  subscribe(sessionId: string, onChange: () => void) {
    const onMsg = (e: MessageEvent) => e.data === sessionId && onChange();
    const onStorage = (e: StorageEvent) => e.key === LS_PREFIX + sessionId && onChange();
    this.bc?.addEventListener("message", onMsg);
    window.addEventListener("storage", onStorage);
    return () => {
      this.bc?.removeEventListener("message", onMsg);
      window.removeEventListener("storage", onStorage);
    };
  }

  notify() {
    /* writes already broadcast */
  }
}

let instance: BoothClient | null = null;

export function getBoothClient(): BoothClient {
  if (!instance) instance = isSupabaseConfigured ? new SupabaseBoothClient() : new LocalBoothClient();
  return instance;
}
