"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { iceServers, openLiveChannel, type Envelope, type LiveChannel, type LiveMessage } from "@/services/live-channel";
import type { Role } from "@/types/booth";

export type LinkState = "waiting" | "connecting" | "connected" | "failed";
type Control = Extract<LiveMessage, { type: "shoot" | "retake" | "next" | "finish" }>;

const PING_MS = 3000;
const OFFLINE_AFTER_MS = 9000;
const CONNECT_TIMEOUT_MS = 15000;
const RETRY_MS = 8000;

interface Options {
  sessionId: string;
  role: Role;
  /** shared encryption key: undefined while loading, null in demo mode */
  secret: string | null | undefined;
  name: string;
  /** my camera stream (video only) */
  stream: MediaStream | null;
  /** my microphone track, or null when muted */
  micTrack: MediaStreamTrack | null;
  mirrored: boolean;
  /** my current pose, so a reconnecting partner can catch up */
  slot: number;
  onControl: (msg: Control) => void;
}

/**
 * Live link between the two people: presence, a direct WebRTC video (and
 * optional voice) connection, and the shared shoot controls.
 *
 * Person A (host) always makes the WebRTC offer and Person B answers, which
 * avoids "both offered at once" glare. Media is sent through fixed
 * transceivers, so switching camera or toggling the mic just swaps a track —
 * no renegotiation.
 */
export function useLiveLink({ sessionId, role, secret, name, stream, micTrack, mirrored, slot, onControl }: Options) {
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [partnerInfo, setPartnerInfo] = useState<{ name: string; mirrored: boolean; slot: number } | null>(null);
  const [linkState, setLinkState] = useState<LinkState>("waiting");
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const channel = useRef<LiveChannel | null>(null);
  const pc = useRef<RTCPeerConnection | null>(null);
  const pcId = useRef("");
  const pendingIce = useRef<{ id: string; candidate: RTCIceCandidateInit }[]>([]);
  const lastSeen = useRef(0);
  const lastOffer = useRef(0);
  const connectTimer = useRef<number | undefined>(undefined);

  // latest values for use inside long-lived callbacks
  const latest = useRef({ name, mirrored, slot, stream, micTrack, onControl });
  useEffect(() => {
    latest.current = { name, mirrored, slot, stream, micTrack, onControl };
  });

  const attachTracks = useCallback((conn: RTCPeerConnection) => {
    const { stream: s, micTrack: mic } = latest.current;
    for (const t of conn.getTransceivers()) {
      const kind = t.receiver.track?.kind;
      const track = kind === "video" ? (s?.getVideoTracks()[0] ?? null) : kind === "audio" ? mic : null;
      if (t.sender.track !== track) void t.sender.replaceTrack(track).catch(() => {});
    }
  }, []);

  const closePeer = useCallback(() => {
    window.clearTimeout(connectTimer.current);
    pc.current?.close();
    pc.current = null;
    pcId.current = "";
    setRemoteStream(null);
  }, []);

  const newPeer = useCallback((id: string) => {
    closePeer();
    const conn = new RTCPeerConnection({ iceServers: iceServers() });
    pc.current = conn;
    pcId.current = id;
    pendingIce.current = pendingIce.current.filter((p) => p.id === id);
    const remote = new MediaStream();
    conn.ontrack = (e) => {
      if (!remote.getTracks().includes(e.track)) remote.addTrack(e.track);
      setRemoteStream(remote);
    };
    conn.onicecandidate = (e) => {
      if (e.candidate) channel.current?.send({ type: "ice", id, candidate: e.candidate.toJSON() });
    };
    conn.onconnectionstatechange = () => {
      if (pc.current !== conn) return;
      const s = conn.connectionState;
      if (s === "connected") {
        window.clearTimeout(connectTimer.current);
        setLinkState("connected");
      } else if (s === "failed") setLinkState("failed");
      else if (s === "disconnected" || s === "connecting" || s === "new") setLinkState("connecting");
    };
    setLinkState("connecting");
    window.clearTimeout(connectTimer.current);
    connectTimer.current = window.setTimeout(() => {
      if (pc.current === conn && conn.connectionState !== "connected") setLinkState("failed");
    }, CONNECT_TIMEOUT_MS);
    return conn;
  }, [closePeer]);

  /** host only: (re)start the call */
  const makeOffer = useCallback(async () => {
    lastOffer.current = Date.now();
    const id = Math.random().toString(36).slice(2, 10);
    const conn = newPeer(id);
    conn.addTransceiver("video", { direction: "sendrecv" });
    conn.addTransceiver("audio", { direction: "sendrecv" });
    attachTracks(conn);
    try {
      await conn.setLocalDescription(await conn.createOffer());
      if (pc.current === conn) channel.current?.send({ type: "offer", id, sdp: conn.localDescription!.toJSON() });
    } catch {
      setLinkState("failed");
    }
  }, [newPeer, attachTracks]);

  const flushIce = async (conn: RTCPeerConnection, id: string) => {
    const mine = pendingIce.current.filter((p) => p.id === id);
    pendingIce.current = pendingIce.current.filter((p) => p.id !== id);
    for (const p of mine) await conn.addIceCandidate(p.candidate).catch(() => {});
  };

  const handle = useCallback(
    async (msg: Envelope) => {
      lastSeen.current = Date.now();
      setPartnerOnline(true);
      const healthy = () => {
        const s = pc.current?.connectionState;
        return s === "connected" || s === "connecting" || s === "new";
      };

      switch (msg.type) {
        case "hello":
          setPartnerInfo({ name: msg.name, mirrored: msg.mirrored, slot: msg.slot });
          if (!msg.reply) {
            const l = latest.current;
            channel.current?.send({ type: "hello", reply: true, name: l.name, mirrored: l.mirrored, slot: l.slot });
          }
          // a fresh hello means the partner (re)loaded: start a new call
          if (role === "host" && (!msg.reply || !healthy())) void makeOffer();
          break;
        case "ping":
          if (role === "host" && !healthy() && Date.now() - lastOffer.current > RETRY_MS) void makeOffer();
          break;
        case "bye":
          lastSeen.current = 0;
          setPartnerOnline(false);
          closePeer();
          setLinkState("waiting");
          break;
        case "offer": {
          if (role !== "guest") break;
          const conn = newPeer(msg.id);
          try {
            await conn.setRemoteDescription(msg.sdp);
            conn.getTransceivers().forEach((t) => (t.direction = "sendrecv"));
            attachTracks(conn);
            await flushIce(conn, msg.id);
            await conn.setLocalDescription(await conn.createAnswer());
            if (pc.current === conn) channel.current?.send({ type: "answer", id: msg.id, sdp: conn.localDescription!.toJSON() });
          } catch {
            setLinkState("failed");
          }
          break;
        }
        case "answer": {
          const conn = pc.current;
          if (role !== "host" || !conn || msg.id !== pcId.current || conn.signalingState !== "have-local-offer") break;
          try {
            await conn.setRemoteDescription(msg.sdp);
            await flushIce(conn, msg.id);
          } catch {
            setLinkState("failed");
          }
          break;
        }
        case "ice": {
          const conn = pc.current;
          if (conn && msg.id === pcId.current && conn.remoteDescription) {
            await conn.addIceCandidate(msg.candidate).catch(() => {});
          } else {
            pendingIce.current = [...pendingIce.current.slice(-40), { id: msg.id, candidate: msg.candidate }];
          }
          break;
        }
        default:
          latest.current.onControl(msg);
      }
    },
    [role, makeOffer, newPeer, attachTracks, closePeer],
  );

  // open the channel, say hello, keep a heartbeat
  useEffect(() => {
    if (secret === undefined) return;
    const ch = openLiveChannel(sessionId, role, secret, (m) => void handle(m));
    channel.current = ch;
    const l = latest.current;
    ch.send({ type: "hello", reply: false, name: l.name, mirrored: l.mirrored, slot: l.slot });
    const beat = window.setInterval(() => {
      ch.send({ type: "ping" });
      if (lastSeen.current && Date.now() - lastSeen.current > OFFLINE_AFTER_MS) {
        lastSeen.current = 0;
        setPartnerOnline(false);
        closePeer();
        setLinkState("waiting");
      }
    }, PING_MS);
    const bye = () => ch.send({ type: "bye" });
    window.addEventListener("pagehide", bye);
    return () => {
      window.removeEventListener("pagehide", bye);
      window.clearInterval(beat);
      bye();
      ch.close();
      channel.current = null;
      closePeer();
    };
  }, [sessionId, role, secret, handle, closePeer]);

  // swap tracks in place when the camera or mic changes
  useEffect(() => {
    if (pc.current) attachTracks(pc.current);
  }, [stream, micTrack, attachTracks]);

  // tell the partner if my camera starts/stops mirroring (e.g. switched to the back camera)
  useEffect(() => {
    channel.current?.send({ type: "hello", reply: true, name, mirrored, slot });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mirrored]);

  const send = useCallback((msg: Control) => channel.current?.send(msg), []);
  const reconnect = useCallback(() => {
    const l = latest.current;
    if (role === "host") void makeOffer();
    else channel.current?.send({ type: "hello", reply: false, name: l.name, mirrored: l.mirrored, slot: l.slot });
  }, [role, makeOffer]);

  return { partnerOnline, partnerInfo, linkState, remoteStream, send, reconnect };
}
