"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  CameraOff,
  Check,
  ImageUp,
  RotateCcw,
  SwitchCamera,
  Timer,
} from "lucide-react";
import { useCamera, type CameraStatus } from "@/hooks/useCamera";
import { POSES_PER_PACK, poseText, type PoseGuide } from "@/lib/poses";
import type { BoothMode, PosePackId, Role } from "@/types/booth";
import { captureFrame, fileToPhoto } from "@/utils/image";
import { useSound } from "@/components/shared/SoundProvider";
import { Button } from "@/components/shared/Button";

const CAMERA_MESSAGES: Partial<
  Record<CameraStatus, { title: string; body: string }>
> = {
  denied: {
    title: "The elves can't see you yet",
    body: "Camera access was blocked. Allow the camera in your browser's address bar and try again — or upload photos instead.",
  },
  "no-camera": {
    title: "No camera found in this sleigh",
    body: "We couldn't find a camera on this device. You can upload four photos instead.",
  },
  busy: {
    title: "Your camera is busy elsewhere",
    body: "Another app (like a video call) may be using it. Close it and try again, or upload photos instead.",
  },
  insecure: {
    title: "The camera needs a secure connection",
    body: "Browsers only allow cameras on https:// pages or localhost. You can upload photos instead.",
  },
  error: {
    title: "A snowflake got in the lens",
    body: "Something went wrong starting your camera. Try again or upload photos instead.",
  },
};

interface Props {
  /** slot index currently being shot (0-3) */
  slot: number;
  role: Role;
  mode: BoothMode;
  posePack: PosePackId;
  /** the other person's name (or a placeholder) */
  partnerName: string;
  /** for the guest: Person A's photo for this same pose, shown beside the camera */
  partnerPhotoUrl?: string | null;
  onConfirm: (slot: number, photo: Blob) => void;
  maxWidth?: number;
}

type Phase = "live" | "countdown" | "review";

export function CameraBooth({
  slot,
  role,
  mode,
  posePack,
  partnerName,
  partnerPhotoUrl,
  onConfirm,
  maxWidth,
}: Props) {
  const {
    status,
    devices,
    mirrored,
    videoRef,
    setVideoRef,
    start,
    switchCamera,
  } = useCamera(true);
  const { play } = useSound();
  const [phase, setPhase] = useState<Phase>("live");
  const [count, setCount] = useState(3);
  const [flash, setFlash] = useState(0);
  const [captured, setCaptured] = useState<{ blob: Blob; url: string } | null>(
    null,
  );
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const pose = poseText(posePack, slot, role, partnerName, mode);
  const together = mode === "together";
  const cameraReady = status === "ready";
  const camMsg = CAMERA_MESSAGES[status];

  // Free the blob URL when the review is dismissed
  useEffect(
    () => () => void (captured && URL.revokeObjectURL(captured.url)),
    [captured],
  );

  // Countdown → capture
  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      const v = videoRef.current;
      if (!v) return;
      play("shutter");

      setFlash((f) => f + 1);
      captureFrame(v, mirrored, maxWidth)
        .then((blob) => {
          setCaptured({ blob, url: URL.createObjectURL(blob) });
          setPhase("review");
        })
        .catch(() => setPhase("live"));
      return;
    }
    play(count === 1 ? "go" : "tick");
    const t = window.setTimeout(() => setCount((c) => c - 1), 900);
    return () => window.clearTimeout(t);
  }, [phase, count, videoRef, mirrored, maxWidth, play]);

  const startCountdown = () => {
    setCount(3);
    setPhase("countdown");
  };

  const keep = () => {
    if (!captured) return;
    play("chime");
    onConfirm(slot, captured.blob);
    setCaptured(null);
    setPhase("live");
  };

  const retake = () => {
    setCaptured(null);
    setPhase("live");
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setUploadError("");
      const blob = await fileToPhoto(file, maxWidth);
      setCaptured({ blob, url: URL.createObjectURL(blob) });
      setPhase("review");
    } catch (err) {
      setUploadError(
        (err as Error).message ||
          "That image couldn't be opened. Try another one.",
      );
    }
  };

  const cameraSide = role === "host" ? "left" : "right";

  const cameraCell = (
    <div className="relative aspect-[4/3] overflow-hidden bg-pine-950">
      {/* live video */}
      <video
        ref={setVideoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          cameraReady && phase !== "review" ? "opacity-100" : "opacity-0"
        } ${mirrored ? "-scale-x-100" : ""}`}
      />

      {/* captured preview */}
      {phase === "review" && captured && (
        <motion.img
          src={captured.url}
          alt={`Your photo for pose ${slot + 1}`}
          initial={{ scale: 1.06, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
        {phase === "review"
          ? "Your photo"
          : together
            ? "Everyone · live"
            : "You · live"}
      </span>

      {/* camera status */}
      {!cameraReady && phase !== "review" && (
        <div className="absolute inset-0 grid place-items-center p-3 text-center text-ivory">
          {status === "requesting" || status === "idle" ? (
            <div className="flex flex-col items-center gap-2">
              <Camera className="h-8 w-8 animate-pulse text-gold-300" />
              <p className="text-xs text-ivory/80 sm:text-sm">
                Warming up the camera… allow access when asked.
              </p>
            </div>
          ) : (
            camMsg && (
              <div className="max-w-sm">
                <CameraOff className="mx-auto h-8 w-8 text-gold-300" />
                <p className="mt-2 font-display text-base sm:text-xl">
                  {camMsg.title}
                </p>
                <p className="mt-1 hidden text-sm text-ivory/75 sm:block">
                  {camMsg.body}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {status !== "insecure" && status !== "no-camera" && (
                    <Button size="sm" variant="light" onClick={() => start()}>
                      Try again
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="gold"
                    onClick={() => fileRef.current?.click()}
                  >
                    <ImageUp className="h-4 w-4" /> Upload
                  </Button>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* countdown */}
      <AnimatePresence>
        {phase === "countdown" && count > 0 && (
          <motion.div
            key={count}
            initial={{ scale: 1.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.2, 0.9, 0.3, 1.2] }}
            className="absolute inset-0 grid place-items-center"
          >
            <span className="grid h-20 w-20 place-items-center rounded-full bg-cranberry-600/85 font-display text-5xl text-ivory shadow-[0_0_60px_rgba(196,42,69,0.6)] ring-4 ring-gold-300/70 backdrop-blur sm:h-32 sm:w-32 sm:text-7xl">
              {count}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* flash */}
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

      {/* switch camera */}
      {cameraReady && devices.length > 1 && phase === "live" && (
        <button
          type="button"
          onClick={switchCamera}
          className={`absolute top-2 grid h-10 w-10 place-items-center rounded-full bg-black/40 text-white backdrop-blur transition hover:bg-black/60 ${
            cameraSide === "left" ? "left-2" : "right-2"
          }`}
          aria-label="Switch camera"
        >
          <SwitchCamera className="h-5 w-5" />
        </button>
      )}
    </div>
  );

  const partnerCell =
    role === "guest" ? (
      <div className="relative aspect-[4/3] overflow-hidden bg-pine-900">
        {partnerPhotoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={partnerPhotoUrl}
            alt={`${partnerName}'s photo for this pose`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
          {partnerName}
        </span>
      </div>
    ) : (
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[repeating-linear-gradient(135deg,#0b2a20_0_14px,#0f3d2e_14px_28px)] p-3 text-center">
        <div className="text-ivory/80">
          <svg
            viewBox="0 0 64 64"
            className="mx-auto h-10 w-10 opacity-60 sm:h-14 sm:w-14"
            aria-hidden
          >
            <circle cx="32" cy="22" r="11" fill="currentColor" />
            <path d="M10 60c2-14 11-21 22-21s20 7 22 21z" fill="currentColor" />
          </svg>
          <p className="mt-1 text-xs sm:text-sm">
            {partnerName}&rsquo;s half goes here
          </p>
        </div>
      </div>
    );

  return (
    <div className="w-full">
      {/* pose prompt */}
      <AnimatePresence mode="wait">
        <motion.div
          key={slot}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mb-3 flex items-start gap-3"
        >
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-cranberry-600 text-2xl shadow-card"
            aria-hidden
          >
            {pose.emoji}
          </span>
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-cranberry-600 uppercase">
              Pose {slot + 1} of {POSES_PER_PACK}
            </p>
            <h3 className="font-display text-xl leading-tight text-pine-900 sm:text-2xl">
              {pose.title}
            </h3>
            <p className="mt-0.5 text-sm text-ink-soft">{pose.hint}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* same room: one big camera for everyone */}
      {together ? (
        <div
          className="relative mx-auto"
          // keep the Take photo button on screen: width follows the available height (4:3 frame)
          style={{ maxWidth: "min(48rem, calc((100svh - 300px) * 4 / 3))" }}
        >
          <div className="relative overflow-hidden rounded-3xl bg-pine-950 shadow-card ring-4 ring-gold-500/40">
            {cameraCell}
          </div>
          <p className="mt-2 text-center text-xs text-ink-soft">
            Squeeze everyone into the frame — set the device down or hold it at
            arm&rsquo;s length.
          </p>
        </div>
      ) : (
        /* stage: the two halves of this row, joined exactly as in the final strip */
        <div className="relative mx-auto max-w-4xl">
          <div className="relative grid grid-cols-2 overflow-hidden rounded-3xl bg-pine-950 shadow-card ring-4 ring-gold-500/40">
            {role === "host" ? (
              <>
                {cameraCell}
                {partnerCell}
              </>
            ) : (
              <>
                {partnerCell}
                {cameraCell}
              </>
            )}
            {/* seam + pose guide across both halves */}
            {phase !== "review" && <SeamGuide guide={pose.guide} role={role} />}
          </div>
          <p className="mt-2 text-center text-xs text-ink-soft">
            {role === "host"
              ? `Your photo sits on the left, ${partnerName}'s on the right — pose toward the middle line.`
              : `${partnerName}'s photo is on the left. Line your pose up with theirs across the middle line.`}
          </p>
        </div>
      )}

      {/* controls */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {phase === "review" ? (
          <>
            <Button variant="outline" onClick={retake}>
              <RotateCcw className="h-4 w-4" /> Retake
            </Button>
            <Button variant="primary" onClick={keep}>
              <Check className="h-4 w-4" />{" "}
              {slot < POSES_PER_PACK - 1 ? "Keep it · next pose" : "Keep it"}
            </Button>
          </>
        ) : (
          <>
            <Button
              size="lg"
              variant="primary"
              onClick={startCountdown}
              disabled={!cameraReady || phase === "countdown"}
              className="min-w-52"
            >
              <Timer className="h-5 w-5" />{" "}
              {phase === "countdown" ? "Smile!" : "Take photo"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileRef.current?.click()}
              className="text-ink-soft"
            >
              <ImageUp className="h-4 w-4" /> Upload instead
            </Button>
          </>
        )}
      </div>
      {uploadError && (
        <p className="mt-2 text-center text-sm text-cranberry-600">
          {uploadError}
        </p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onFile}
      />
    </div>
  );
}

/** Dashed guide drawn across the seam so both people line their poses up. */
export function SeamGuide({ guide, role }: { guide: PoseGuide; role: Role }) {
  const stroke = "rgba(255,255,255,0.75)";
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 300"
      preserveAspectRatio="none"
    >
      <line
        x1="400"
        y1="0"
        x2="400"
        y2="300"
        stroke="rgba(232,207,134,0.8)"
        strokeWidth="2"
        strokeDasharray="6 8"
        vectorEffect="non-scaling-stroke"
      />
      {guide === "heart" && (
        <path
          d="M400 255 C 330 205, 320 140, 362 128 C 384 122, 398 138, 400 152 C 402 138, 416 122, 438 128 C 480 140, 470 205, 400 255 Z"
          fill="rgba(255,92,122,0.12)"
          stroke={stroke}
          strokeWidth="2.5"
          strokeDasharray="8 7"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {guide === "lean" && (
        <g
          stroke={stroke}
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        >
          <path
            d="M300 70 L370 70 M352 58 L370 70 L352 82"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M500 70 L430 70 M448 58 L430 70 L448 82"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )}
      {guide === "highfive" && (
        <g
          stroke={stroke}
          strokeWidth="2.5"
          fill="rgba(255,255,255,0.1)"
          strokeDasharray="7 6"
        >
          {/* two open palms meeting at the seam */}
          <path
            d="M398 205 L398 110 Q398 98 386 98 L352 98 Q340 98 340 112 L340 190 Q340 205 356 205 Z"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M402 205 L402 110 Q402 98 414 98 L448 98 Q460 98 460 112 L460 190 Q460 205 444 205 Z"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      )}
      {guide === "kiss" && (
        <g fill="rgba(255,92,122,0.55)">
          {[0, 1, 2, 3].map((k) => (
            <circle
              key={k}
              cx={330 + k * 46}
              cy={150 - (role === "host" ? k : 3 - k) * 6}
              r={7 + k}
            />
          ))}
        </g>
      )}
    </svg>
  );
}
