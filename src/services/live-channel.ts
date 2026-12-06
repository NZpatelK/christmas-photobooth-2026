"use client";

import { getBrowserClient, isSupabaseConfigured } from "@/lib/supabase/browser";
import type { Role } from "@/types/booth";

/*
 * A tiny message bus between the two people in a LIVE session.
 *
 * It carries WebRTC signalling (offer/answer/ICE — needed to connect the two
 * browsers directly) and the shared shoot controls (start countdown, next
 * pose…). Video itself flows peer-to-peer and never touches the server.
 *
 * - With Supabase: Realtime Broadcast. Every message is END-TO-END ENCRYPTED
 *   with AES-GCM using a key only the two participants can get from our API
 *   (it needs a participant token). Anyone else listening — even someone with
 *   the invitation link — sees only ciphertext: no IP addresses, no SDP, and
 *   they can't forge messages (GCM rejects anything not made with the key).
 *   The channel name is derived from the key too, so it can't be guessed
 *   from the session id.
 * - Demo mode: BroadcastChannel, which never leaves this browser.
 */

export type LiveMessage =
  | { type: "hello"; reply: boolean; name: string; mirrored: boolean; slot: number }
  | { type: "ping" }
  | { type: "bye" }
  // `id` names one call attempt, so a late answer from an older attempt is ignored
  | { type: "offer"; id: string; sdp: RTCSessionDescriptionInit }
  | { type: "answer"; id: string; sdp: RTCSessionDescriptionInit }
  | { type: "ice"; id: string; candidate: RTCIceCandidateInit }
  | { type: "shoot"; slot: number }
  | { type: "retake"; slot: number }
  | { type: "next"; slot: number }
  | { type: "finish" };

export type Envelope = LiveMessage & { from: Role };

export interface LiveChannel {
  send(msg: LiveMessage): void;
  close(): void;
}

/**
 * Messages older than this are dropped, so recorded traffic can't be replayed
 * later (repeats inside the window are caught by the IV check). Generous
 * enough for a phone whose clock is a little off.
 */
const MAX_AGE_MS = 5 * 60_000;

const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const fromB64Url = (s: string) => unb64(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));

async function prepareKey(rawKey: string) {
  const raw = fromB64Url(rawKey);
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", raw));
  const room = Array.from(digest.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
  return { key, room };
}

function isEnvelope(v: unknown, me: Role): v is Envelope {
  const m = v as Envelope | null;
  return Boolean(m && typeof m === "object" && typeof m.type === "string" && (m.from === "host" || m.from === "guest") && m.from !== me);
}

/**
 * @param secret the participants' shared key from `getLiveKey`, or null in demo mode
 */
export function openLiveChannel(
  sessionId: string,
  me: Role,
  secret: string | null,
  onMessage: (msg: Envelope) => void,
): LiveChannel {
  if (isSupabaseConfigured) {
    if (!secret) return { send() {}, close() {} };
    const sb = getBrowserClient()!;
    let closed = false;
    let ready = false;
    const queue: Envelope[] = [];
    const seen = new Set<string>();
    let channel: ReturnType<typeof sb.channel> | null = null;
    const prepared = prepareKey(secret);

    const push = async (env: Envelope) => {
      const { key } = await prepared;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const plain = new TextEncoder().encode(JSON.stringify({ ...env, at: Date.now() }));
      const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
      await channel?.send({ type: "broadcast", event: "live", payload: { iv: b64(iv), ct: b64(ct) } });
    };

    const receive = async (payload: unknown) => {
      const p = payload as { iv?: string; ct?: string } | null;
      if (!p || typeof p.iv !== "string" || typeof p.ct !== "string" || p.ct.length > 64_000) return;
      if (seen.has(p.iv)) return; // replayed message
      try {
        const { key } = await prepared;
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(p.iv) }, key, unb64(p.ct));
        const msg = JSON.parse(new TextDecoder().decode(plain)) as Envelope & { at?: number };
        if (typeof msg.at !== "number" || Math.abs(Date.now() - msg.at) > MAX_AGE_MS) return;
        seen.add(p.iv);
        if (seen.size > 2000) seen.clear();
        if (isEnvelope(msg, me)) onMessage(msg);
      } catch {
        /* not encrypted with our key: forged or corrupted — ignore */
      }
    };

    void prepared.then(({ room }) => {
      if (closed) return;
      channel = sb.channel(`live:${room}`, { config: { broadcast: { self: false } } });
      channel
        .on("broadcast", { event: "live" }, ({ payload }) => void receive(payload))
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            ready = true;
            queue.splice(0).forEach((m) => void push(m).catch(() => {}));
          }
        });
    });

    return {
      send(msg) {
        const env = { ...msg, from: me } as Envelope;
        if (ready) void push(env).catch(() => {});
        else queue.push(env);
      },
      close() {
        closed = true;
        if (channel) void sb.removeChannel(channel);
      },
    };
  }

  // demo mode: same-origin tabs only
  if (typeof BroadcastChannel === "undefined") return { send() {}, close() {} };
  const bc = new BroadcastChannel(`xmas-booth-live:${sessionId}`);
  bc.onmessage = (e) => isEnvelope(e.data, me) && onMessage(e.data);
  return {
    send(msg) {
      bc.postMessage({ ...msg, from: me });
    },
    close() {
      bc.close();
    },
  };
}

/** STUN finds a direct route; an optional TURN relay helps strict networks. */
export function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
  const turn = process.env.NEXT_PUBLIC_TURN_URL;
  if (turn) {
    servers.push({
      urls: turn.split(",").map((u) => u.trim()),
      username: process.env.NEXT_PUBLIC_TURN_USERNAME,
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL,
    });
  }
  return servers;
}
