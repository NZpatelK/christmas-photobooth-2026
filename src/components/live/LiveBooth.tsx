"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  CameraOff,
  ImageUp,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  SwitchCamera,
  Timer,
  UserRound,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import { useCamera } from "@/hooks/useCamera";
import { useLiveLink, type LinkState } from "@/hooks/useLiveLink";
import { toBoothError, type BoothError } from "@/lib/errors";
import { POSES_PER_PACK, posePack, poseText } from "@/lib/poses";
import type { BoothClient } from "@/services/booth-client";
import { PHOTOS_PER_PERSON, type Identity, type SessionState } from "@/types/booth";
import { captureFrame, fileToPhoto } from "@/utils/image";
import { SeamGuide } from "@/components/camera/CameraBooth";
import { InviteModal } from "@/components/photobooth/InviteModal";
import { Button } from "@/components/shared/Button";
import { DemoModeBanner, InlineError, OfflineBanner } from "@/components/shared/Notices";
import { Logo, SoundToggles } from "@/components/shared/SiteHeader";
import { useSound } from "@/components/shared/SoundProvider";

interface Props {
  sessionId: string;
  state: SessionState;
  identity: Identity;
  client: BoothClient;
  online: boolean;
  refresh: () => Promise<void>;
  notify: () => void;
}

type Phase = "live" | "countdown" | "review";
interface Shot {
  url: string;
  blob: Blob;
  status: "uploading" | "done" | "error";
}

const COUNT_FROM = 3;
const TICK_MS = 900;

/**
 * Live mode: both people are on camera at the same moment. Each sees their own
 * camera and the partner's live video side by side — joined exactly like a row
 * of the final strip — and either one can start a shared countdown. When it
 * hits zero each device captures its OWN camera at full quality and uploads it,
 * so the strip never uses compressed video-call frames.
 */
export function LiveBooth({ sessionId, state, identity, client, online, refresh, notify }: Props) {
  const { play } = useSound();
  const isHost = identity.role === "host";
  const me = state[identity.role]!;
  const partner = state[isHost ? "guest" : "host"];
  const partnerName = partner?.name ?? "Your partner";
  // the host sees the invitation first, until they close it or the partner arrives
  const needsInvite = isHost && !partner;
  const [inviteOpen, setInviteOpen] = useState(needsInvite);
  const closeInvite = useCallback(() => setInviteOpen(false), []);

  const cam = useCamera(true);
  const { status: camStatus, devices, mirrored, stream, videoRef, setVideoRef, start: startCamera, switchCamera } = cam;
  const cameraReady = camStatus === "ready";

  /* ------------------------------ shoot state ------------------------------ */
  const [slot, setSlot] = useState(() => {
    const open = Array.from({ length: PHOTOS_PER_PERSON }, (_, i) => i).find(
      (i) => !me.photos[i] || !partner?.photos[i],
    );
    return open ?? PHOTOS_PER_PERSON - 1;
  });
  const [phase, setPhase] = useState<Phase>(() =>
    me.photos.every(Boolean) && partner?.photos.every(Boolean) ? "review" : "live",
  );
  const [count, setCount] = useState(COUNT_FROM);
  const [flash, setFlash] = useState(0);
  const [shots, setShots] = useState<Record<number, Shot>>({});
  const [snaps, setSnaps] = useState<Record<number, string>>({});
  /** partner's photo key for a slot when the countdown started — a different key means their new photo arrived */
  const [partnerKeyAtShoot, setPartnerKeyAtShoot] = useState<Record<number, string | null>>({});
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<BoothError | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /* ------------------------------ mic & speaker ------------------------------ */
  const [micTrack, setMicTrack] = useState<MediaStreamTrack | null>(null);
  const [micError, setMicError] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const toggleMic = async () => {
    if (micTrack) {
      micTrack.stop();
      setMicTrack(null);
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      setMicTrack(s.getAudioTracks()[0] ?? null);
      setMicError(false);
    } catch {
      setMicError(true);
    }
  };
  useEffect(() => () => micTrack?.stop(), [micTrack]);

  /* ------------------------------ shared controls ------------------------------ */
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const beginCountdown = useCallback(
    (s: number) => {
      // both people may press at the same moment: the first countdown wins
      if (phaseRef.current === "countdown") return;
      phaseRef.current = "countdown";
      setSlot(s);
      setCount(COUNT_FROM);
      setPartnerKeyAtShoot((k) => ({ ...k, [s]: partner?.photos[s]?.key ?? null }));
      setPhase("countdown");
    },
    [partner],
  );

  const goTo = useCallback((s: number) => {
    setSlot(s);
    setPhase("live");
    setSnaps((x) => {
      const next = { ...x };
      delete next[s];
      return next;
    });
  }, []);

  const finishRef = useRef<() => void>(() => {});

  // end-to-end key for our live messages (only participants can fetch it)
  const [secret, setSecret] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    client
      .getLiveKey(identity)
      .then((k) => alive && setSecret(k))
      .catch((e) => alive && setError(toBoothError(e)));
    return () => {
      alive = false;
    };
  }, [client, identity]);

  const link = useLiveLink({
    sessionId,
    role: identity.role,
    secret,
    name: me.name,
    stream,
    micTrack,
    mirrored,
    slot,
    onControl: (msg) => {
      if (msg.type === "shoot") beginCountdown(msg.slot);
      else if (msg.type === "retake" || msg.type === "next") goTo(msg.slot);
      else if (msg.type === "finish") finishRef.current();
    },
  });
  const { partnerOnline, partnerInfo, linkState, remoteStream } = link;
  const partnerMirrored = partnerInfo?.mirrored ?? true;

  // a partner who reconnects further along pulls us forward to their pose
  useEffect(() => {
    if (partnerInfo && partnerInfo.slot > slot && phase === "live") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSlot(partnerInfo.slot);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerInfo]);

  // pick up the partner's photo as soon as it's uploaded
  useEffect(() => {
    if (partnerOnline) void refresh();
  }, [partnerOnline, refresh]);

  /* ------------------------------ remote video ------------------------------ */
  const remoteRef = useRef<HTMLVideoElement | null>(null);
  const setRemoteRef = useCallback(
    (el: HTMLVideoElement | null) => {
      remoteRef.current = el;
      if (el && el.srcObject !== remoteStream) {
        el.srcObject = remoteStream;
        // browsers may block sound until the page is tapped: fall back to muted
        el.play().catch(() => {
          el.muted = true;
          void el.play().catch(() => {});
        });
      }
    },
    [remoteStream],
  );
  const remoteLive = linkState === "connected" && Boolean(remoteStream);

  /* ------------------------------ capture ------------------------------ */
  const upload = useCallback(
    async (s: number, blob: Blob) => {
      setShots((x) => ({ ...x, [s]: { ...x[s], blob, status: "uploading" } }));
      try {
        await client.uploadPhoto(identity, s, blob);
        setShots((x) => ({ ...x, [s]: { ...x[s], status: "done" } }));
        setError(null);
        notify();
        void refresh();
      } catch (e) {
        setShots((x) => ({ ...x, [s]: { ...x[s], status: "error" } }));
        setError(toBoothError(e));
      }
    },
    [client, identity, notify, refresh],
  );

  const keepShot = useCallback(
    (s: number, blob: Blob) => {
      const url = URL.createObjectURL(blob);
      setShots((x) => {
        if (x[s]) URL.revokeObjectURL(x[s].url);
        return { ...x, [s]: { url, blob, status: "uploading" } };
      });
      void upload(s, blob);
    },
    [upload],
  );

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      play("shutter");
      // the countdown reaching zero drives the capture
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFlash((f) => f + 1);
      const s = slot;
      const v = videoRef.current;
      if (v && cameraReady) {
        captureFrame(v, mirrored)
          .then((blob) => keepShot(s, blob))
          .catch(() => {});
      }
      // instant preview of the partner from the live video, until their real photo arrives
      const r = remoteRef.current;
      if (r && r.videoWidth) {
        captureFrame(r, partnerMirrored, 640)
          .then((b) => setSnaps((x) => ({ ...x, [s]: URL.createObjectURL(b) })))
          .catch(() => {});
      }
      setPhase("review");
      return;
    }
    play(count === 1 ? "go" : "tick");
    const t = window.setTimeout(() => setCount((c) => c - 1), TICK_MS);
    return () => window.clearTimeout(t);
  }, [phase, count, slot, cameraReady, mirrored, partnerMirrored, videoRef, keepShot, play]);

  /* ------------------------------ actions ------------------------------ */
  const shoot = () => {
    link.send({ type: "shoot", slot });
    beginCountdown(slot);
  };
  const retake = (s: number) => {
    link.send({ type: "retake", slot: s });
    goTo(s);
  };
  const next = () => {
    const s = Math.min(slot + 1, PHOTOS_PER_PERSON - 1);
    link.send({ type: "next", slot: s });
    goTo(s);
  };

  const doFinish = async () => {
    if (finishing || me.completed) return;
    setFinishing(true);
    try {
      await client.completeHalf(identity);
      play("bells");
      notify();
      await refresh();
      setError(null);
    } catch (e) {
      setError(toBoothError(e));
    } finally {
      setFinishing(false);
    }
  };
  useEffect(() => {
    finishRef.current = () => void doFinish();
  });
  const finish = () => {
    link.send({ type: "finish" });
    void doFinish();
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      keepShot(slot, await fileToPhoto(file));
    } catch (err) {
      setError(toBoothError(err));
    }
  };

  /* ------------------------------ derived ------------------------------ */
  const pose = poseText(state.posePack, slot, identity.role, partnerName, "live");
  const myShot = shots[slot];
  const myUrl = (i: number) => shots[i]?.url ?? me.photos[i]?.url ?? null;
  const myDone = (i: number) => (shots[i] ? shots[i].status === "done" : Boolean(me.photos[i]));
  const partnerPhoto = partner?.photos[slot] ?? null;
  const recorded = partnerKeyAtShoot[slot];
  const partnerFresh = Boolean(partnerPhoto) && (recorded === undefined || partnerPhoto!.key !== recorded);
  const pairReady = myDone(slot) && partnerFresh;
  const isLast = slot === PHOTOS_PER_PERSON - 1;
  const allPairs = Array.from({ length: PHOTOS_PER_PERSON }, (_, i) => myDone(i) && Boolean(partner?.photos[i])).every(
    Boolean,
  );
  const canShoot = phase === "live" && partnerOnline && !me.completed;

  /* ------------------------------ cells ------------------------------ */
  const myCell = (
    <div className="relative aspect-[4/3] overflow-hidden bg-pine-950">
      <video
        ref={setVideoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          cameraReady && phase !== "review" ? "opacity-100" : "opacity-0"
        } ${mirrored ? "-scale-x-100" : ""}`}
      />
      {phase === "review" && myShot?.url && (
        <motion.img
          src={myShot.url}
          alt={`Your photo for pose ${slot + 1}`}
          initial={{ scale: 1.06, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {phase === "review" && !myShot && myUrl(slot) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={myUrl(slot)!} alt={`Your photo for pose ${slot + 1}`} className="absolute inset-0 h-full w-full object-cover" />
      )}
      {phase === "review" && !myUrl(slot) && (
        <div className="absolute inset-0 grid place-items-center p-3 text-center text-ivory">
          <div>
            <CameraOff className="mx-auto h-7 w-7 text-gold-300" />
            <p className="mt-1 text-xs sm:text-sm">No camera photo for this pose</p>
            <Button size="sm" variant="gold" className="mt-2" onClick={() => fileRef.current?.click()}>
              <ImageUp className="h-4 w-4" /> Upload one
            </Button>
          </div>
        </div>
      )}
      {!cameraReady && phase !== "review" && (
        <div className="absolute inset-0 grid place-items-center p-3 text-center text-ivory">
          {camStatus === "requesting" || camStatus === "idle" ? (
            <div>
              <Camera className="mx-auto h-8 w-8 animate-pulse text-gold-300" />
              <p className="mt-1 text-xs text-ivory/80 sm:text-sm">Warming up your camera… allow access when asked.</p>
            </div>
          ) : (
            <div>
              <CameraOff className="mx-auto h-8 w-8 text-gold-300" />
              <p className="mt-1 text-xs sm:text-sm">Your camera isn&rsquo;t available — you can upload after each countdown.</p>
              {camStatus !== "insecure" && camStatus !== "no-camera" && (
                <Button size="sm" variant="light" className="mt-2" onClick={() => startCamera()}>
                  Try again
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      {myShot?.status === "uploading" && phase === "review" && (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[11px] text-white">
          <Loader2 className="h-3 w-3 animate-spin" /> Saving
        </span>
      )}
      {myShot?.status === "error" && phase === "review" && (
        <button
          type="button"
          onClick={() => void upload(slot, myShot.blob)}
          className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-cranberry-600 px-2.5 py-1 text-[11px] text-white"
        >
          <RefreshCw className="h-3 w-3" /> Retry upload
        </button>
      )}
      <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
        {phase === "review" ? `${me.name} (you)` : `${me.name} (you) · live`}
      </span>
      {cameraReady && devices.length > 1 && phase === "live" && (
        <button
          type="button"
          onClick={switchCamera}
          aria-label="Switch camera"
          className={`absolute top-2 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 ${
            isHost ? "left-2" : "right-2"
          }`}
        >
          <SwitchCamera className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  const partnerReviewUrl = partnerFresh ? partnerPhoto!.url : (snaps[slot] ?? null);
  const partnerCell = (
    <div className="relative aspect-[4/3] overflow-hidden bg-pine-900">
      {/* live video stays mounted so the connection keeps playing */}
      <video
        ref={setRemoteRef}
        playsInline
        autoPlay
        muted={!speakerOn}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          remoteLive && phase !== "review" ? "opacity-100" : "opacity-0"
        } ${partnerMirrored ? "-scale-x-100" : ""}`}
      />
      {phase === "review" && partnerReviewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={partnerReviewUrl}
          alt={`${partnerName}'s photo for pose ${slot + 1}`}
          className={`absolute inset-0 h-full w-full object-cover transition ${partnerFresh ? "" : "blur-[1px] saturate-50"}`}
        />
      )}
      {phase === "review" && !partnerFresh && (
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[11px] text-white">
          <Loader2 className="h-3 w-3 animate-spin" /> {partnerName}&rsquo;s photo is on its way
        </span>
      )}
      {phase !== "review" && !remoteLive && (
        <PartnerPlaceholder
          joined={Boolean(partner)}
          online={partnerOnline}
          linkState={linkState}
          name={partnerName}
          lastPhoto={partner?.photos[slot]?.url ?? null}
          onReconnect={link.reconnect}
          onInvite={needsInvite ? () => setInviteOpen(true) : undefined}
        />
      )}
      <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
        {partnerName}
        {remoteLive && phase !== "review" ? " · live" : ""}
      </span>
    </div>
  );

  /* ------------------------------ render ------------------------------ */
  const statusPill = !partner
    ? { dot: "bg-gold-500", text: `Waiting for ${partnerName} to join` }
    : !partnerOnline
      ? { dot: "bg-cranberry-500", text: `${partnerName} is away` }
      : linkState === "connected"
        ? { dot: "bg-pine-600 animate-pulse", text: `Live with ${partnerName}` }
        : linkState === "failed"
          ? { dot: "bg-gold-500", text: `${partnerName} is here · video couldn't connect` }
          : { dot: "bg-gold-500 animate-pulse", text: `Connecting to ${partnerName}…` };

  return (
    <div className="relative">
      <OfflineBanner online={online} />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Logo />
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 rounded-full border border-pine-800/15 bg-white/70 px-3 py-1.5 text-xs text-ink-soft sm:inline-flex">
            <span className={`h-2 w-2 rounded-full ${statusPill.dot}`} />
            {statusPill.text}
          </span>
          {needsInvite && (
            <Button size="sm" variant="primary" onClick={() => setInviteOpen(true)}>
              <Share2 className="h-4 w-4" /> Invite
            </Button>
          )}
          <SoundToggles />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <DemoModeBanner />
        <div className="mb-6 text-center">
          <p className="font-script text-2xl text-cranberry-500">{state.title}</p>
          <h1 className="font-display text-3xl font-medium text-pine-900 text-balance sm:text-4xl">
            {me.completed ? "Wrapping up your photo strip…" : "Your live Christmas photoshoot"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft sm:hidden">{statusPill.text}</p>
        </div>

        {error && (
          <div className="mx-auto mb-5 max-w-2xl">
            <InlineError error={error} />
          </div>
        )}

        {/* pose prompt */}
        <div className="mx-auto max-w-4xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={slot}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-3 flex items-start gap-3"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-cranberry-600 text-2xl shadow-card" aria-hidden>
                {pose.emoji}
              </span>
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-cranberry-600 uppercase">
                  Pose {slot + 1} of {POSES_PER_PACK} · together
                </p>
                <h2 className="font-display text-xl leading-tight text-pine-900 sm:text-2xl">{pose.title}</h2>
                <p className="mt-0.5 text-sm text-ink-soft">{pose.hint}</p>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* the joined stage: Person A left, Person B right — exactly like the strip */}
          <div className="relative grid grid-cols-2 overflow-hidden rounded-3xl bg-pine-950 shadow-card ring-4 ring-gold-500/40">
            {isHost ? (
              <>
                {myCell}
                {partnerCell}
              </>
            ) : (
              <>
                {partnerCell}
                {myCell}
              </>
            )}
            {phase !== "review" && <SeamGuide guide={pose.guide} role={identity.role} />}

            {/* one shared countdown, centred on the seam */}
            <AnimatePresence>
              {phase === "countdown" && count > 0 && (
                <motion.div
                  key={count}
                  initial={{ scale: 1.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.2, 0.9, 0.3, 1.2] }}
                  className="pointer-events-none absolute inset-0 grid place-items-center"
                >
                  <span className="grid h-20 w-20 place-items-center rounded-full bg-cranberry-600/85 font-display text-5xl text-ivory shadow-[0_0_60px_rgba(196,42,69,0.6)] ring-4 ring-gold-300/70 backdrop-blur sm:h-32 sm:w-32 sm:text-7xl">
                    {count}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {flash > 0 && (
                <motion.div
                  key={flash}
                  initial={{ opacity: 0.95 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                  className="pointer-events-none absolute inset-0 bg-white"
                />
              )}
            </AnimatePresence>
          </div>
          <p className="mt-2 text-center text-xs text-ink-soft">
            {isHost ? `You're on the left, ${partnerName} on the right` : `${partnerName} is on the left, you're on the right`}
            {" "}— pose toward the middle line. Either of you can start the countdown.
          </p>

          {/* controls */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            {me.completed ? (
              <p className="inline-flex items-center gap-2 text-pine-800">
                <Loader2 className="h-4 w-4 animate-spin" /> Waiting for {partnerName} to finish…
              </p>
            ) : phase === "review" ? (
              <>
                <Button variant="outline" onClick={() => retake(slot)}>
                  <RotateCcw className="h-4 w-4" /> Retake together
                </Button>
                {isLast && allPairs ? (
                  <Button variant="primary" onClick={finish} disabled={finishing}>
                    {finishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Finish our photoshoot
                  </Button>
                ) : (
                  <Button variant="primary" onClick={next} disabled={!pairReady || isLast}>
                    {pairReady ? "Next pose" : "Saving both photos…"} <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </>
            ) : (
              <Button size="lg" variant="primary" onClick={shoot} disabled={!canShoot} className="min-w-60">
                <Timer className="h-5 w-5" />
                {phase === "countdown" ? "Smile!" : partnerOnline ? "Take photo together" : `Waiting for ${partnerName}…`}
              </Button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <ToggleButton on={Boolean(micTrack)} onClick={toggleMic} onIcon={Mic} offIcon={MicOff} label={micTrack ? "Mic on" : "Mic off"} />
            <ToggleButton
              on={speakerOn}
              onClick={() => setSpeakerOn((s) => !s)}
              onIcon={Volume2}
              offIcon={VolumeX}
              label={speakerOn ? `Hear ${partnerName}` : `${partnerName} muted`}
            />
            {phase === "live" && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-ink-soft hover:bg-black/5"
              >
                <ImageUp className="h-4 w-4" /> Upload my photo instead
              </button>
            )}
          </div>
          {micError && (
            <p className="mt-2 text-center text-xs text-cranberry-600">
              We couldn&rsquo;t reach your microphone — you can still pose together without sound.
            </p>
          )}
        </div>

        {/* progress: the four joined rows */}
        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: PHOTOS_PER_PERSON }, (_, i) => {
            const left = isHost ? myUrl(i) : (partner?.photos[i]?.url ?? null);
            const right = isHost ? (partner?.photos[i]?.url ?? null) : myUrl(i);
            const active = i === slot;
            const done = Boolean(left && right);
            return (
              <button
                key={i}
                type="button"
                disabled={!done || phase === "countdown" || me.completed}
                onClick={() => retake(i)}
                className={`group rounded-xl p-1.5 text-left transition ${
                  active ? "bg-cranberry-600/10 ring-2 ring-cranberry-500" : "bg-white/70 ring-1 ring-pine-800/10"
                } ${done && !active ? "hover:ring-gold-500" : ""}`}
                aria-label={done ? `Retake pose ${i + 1} together` : `Pose ${i + 1}`}
              >
                <div className="grid grid-cols-2 overflow-hidden rounded-lg bg-cream">
                  {[left, right].map((u, k) => (
                    <div key={k} className="aspect-[4/3] bg-pine-900/10">
                      {u && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={u} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-1 flex items-center justify-between px-0.5 text-[11px] text-ink-soft">
                  <span>
                    {posePack(state.posePack).poses[i].emoji} Pose {i + 1}
                  </span>
                  {done && !me.completed && <span className="opacity-0 transition group-hover:opacity-100">Retake</span>}
                </p>
              </button>
            );
          })}
        </div>

      </main>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
      <InviteModal
        open={inviteOpen && needsInvite}
        onClose={closeInvite}
        sessionId={sessionId}
        hostName={me.name}
        title={state.title}
        live
      />
    </div>
  );
}

function PartnerPlaceholder({
  joined,
  online,
  linkState,
  name,
  lastPhoto,
  onReconnect,
  onInvite,
}: {
  joined: boolean;
  online: boolean;
  linkState: LinkState;
  name: string;
  lastPhoto: string | null;
  onReconnect: () => void;
  onInvite?: () => void;
}) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(135deg,#0b2a20_0_14px,#0f3d2e_14px_28px)] p-3 text-center text-ivory/85">
      {lastPhoto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lastPhoto} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
      )}
      <div className="relative">
        {online && linkState === "failed" ? (
          <>
            <WifiOff className="mx-auto h-7 w-7 text-gold-300" />
            <p className="mt-1 text-xs sm:text-sm">
              {name} is here, but live video couldn&rsquo;t connect on this network. The countdown still works —
              their photo appears after each shot.
            </p>
            <Button size="sm" variant="light" className="mt-2" onClick={onReconnect}>
              <RefreshCw className="h-4 w-4" /> Try video again
            </Button>
          </>
        ) : online ? (
          <>
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-gold-300" />
            <p className="mt-1 text-xs sm:text-sm">Connecting to {name}&rsquo;s camera…</p>
          </>
        ) : (
          <>
            <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 2.4, repeat: Infinity }}>
              <UserRound className="mx-auto h-9 w-9 opacity-70" />
            </motion.div>
            <p className="mt-1 text-xs sm:text-sm">
              {joined ? `Waiting for ${name} to come back…` : `${name} will appear here live`}
            </p>
            {!joined && onInvite && (
              <Button size="sm" variant="gold" className="mt-2" onClick={onInvite}>
                <Share2 className="h-4 w-4" /> Share invite link
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ToggleButton({
  on,
  onClick,
  onIcon: OnIcon,
  offIcon: OffIcon,
  label,
}: {
  on: boolean;
  onClick: () => void;
  onIcon: typeof Mic;
  offIcon: typeof Mic;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition ${
        on ? "border-pine-700/30 bg-pine-800 text-ivory" : "border-pine-800/20 bg-white/70 text-ink-soft hover:bg-white"
      }`}
    >
      {on ? <OnIcon className="h-4 w-4" /> : <OffIcon className="h-4 w-4" />}
      {label}
    </button>
  );
}
