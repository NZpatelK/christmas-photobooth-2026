"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { StripCanvas } from "@/components/templates/StripCanvas";
import { defaultDesign } from "@/lib/design";
import { samplePhotos } from "@/lib/compose/samples";
import type { StripDesign, TemplateId } from "@/types/booth";

/*
 * The home page's vintage-photobooth look: a booth with a marquee sign and a
 * striped curtain, ticket stubs, a film strip, a contact sheet, photos drying
 * on a clothesline and a printed receipt.
 */

type Photos = ReturnType<typeof samplePhotos>;

function useSamplePhotos() {
  const [photos, setPhotos] = useState<Photos | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPhotos(samplePhotos()), []);
  return photos;
}

function Strip({
  template = "classic",
  names = ["Maya", "Leo"],
  message = "",
  scale,
}: {
  template?: TemplateId;
  names?: [string, string];
  message?: string;
  scale: number;
}) {
  const photos = useSamplePhotos();
  const [design] = useState<StripDesign>(() => ({
    ...defaultDesign(names[0], names[1], "24 December 2026"),
    template,
    message,
  }));
  if (!photos) return <div className="aspect-[640/1240] w-full animate-pulse bg-cream" />;
  return <StripCanvas design={design} hostPhotos={photos.host} guestPhotos={photos.guest} scale={scale} />;
}

/* ------------------------------------------------------------------ */
/* Marquee sign with chasing bulbs                                    */
/* ------------------------------------------------------------------ */

function Bulbs({ n, vertical = false, offset = 0 }: { n: number; vertical?: boolean; offset?: number }) {
  return (
    <div className={`flex ${vertical ? "flex-col" : ""} justify-between`} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <motion.span
          key={i}
          className="block h-2 w-2 rounded-full bg-gold-300"
          animate={{ opacity: [0.25, 1, 0.25], boxShadow: ["0 0 0 #e8cf86", "0 0 8px #e8cf86", "0 0 0 #e8cf86"] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: ((i + offset) % 3) * 0.4 }}
        />
      ))}
    </div>
  );
}

export function MarqueeSign({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-xl bg-ink p-2 text-ivory shadow-card ${className}`}>
      <div className="absolute inset-x-3 top-1"><Bulbs n={14} /></div>
      <div className="absolute inset-x-3 bottom-1"><Bulbs n={14} offset={1} /></div>
      <div className="px-4 py-3 text-center">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero: Santa's photobooth                                           */
/* ------------------------------------------------------------------ */

const LIGHTS = ["#e8cf86", "#c42a45", "#7fc8a9", "#f4a259", "#e8cf86", "#ec8a99", "#7fc8a9", "#c42a45", "#e8cf86"];
const SHOT_MS = 2400;
const PRINT_MS = 4600;
const HOLD_MS = 2800;
const TAKE_MS = 750;
const FEED_STEPS = 18;

/** Where the booth is in its loop: taking the four poses, then printing the strip, then someone takes it. */
type Phase = "idle" | "shoot" | "print" | "hold" | "take";

/** The booth's screen: a 3-2-1 countdown and a flash for each pose, then "printing" while the strip comes out. */
function BoothScreen({ shot, phase }: { shot: number; phase: Phase }) {
  const photos = useSamplePhotos();
  const [frames, setFrames] = useState<[string, string][]>([]);

  useEffect(() => {
    if (!photos) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrames(
      photos.host.map((h, i) => [
        (h as HTMLCanvasElement).toDataURL("image/jpeg", 0.8),
        (photos.guest[i] as HTMLCanvasElement).toDataURL("image/jpeg", 0.8),
      ]),
    );
  }, [photos]);

  const shooting = phase === "shoot";
  const frame = frames[shot];
  return (
    <div className="relative aspect-[8/5] overflow-hidden rounded-lg border-4 border-ink bg-ink">
      {frame && (
        <motion.div
          key={shot}
          className="grid h-full grid-cols-2"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={frame[0]} alt="" className="h-full w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={frame[1]} alt="" className="h-full w-full object-cover" />
        </motion.div>
      )}
      {shooting && (
        <>
          {/* countdown: 3, 2, 1 … then the flash */}
          {[3, 2, 1].map((n, i) => (
            <motion.span
              key={`${shot}-${n}`}
              className="poster absolute inset-0 grid place-items-center text-6xl text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.6)]"
              initial={{ opacity: 0, scale: 1.6 }}
              animate={{ opacity: [0, 1, 0], scale: [1.6, 1, 0.8] }}
              transition={{ duration: 0.45, delay: 0.45 + i * 0.45 }}
            >
              {n}
            </motion.span>
          ))}
          <motion.div
            key={`flash-${shot}`}
            className="absolute inset-0 bg-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.95, 0] }}
            transition={{ duration: 0.4, delay: 1.8 }}
          />
        </>
      )}
      {/* after the fourth pose: the booth prints, then asks you to grab your strip */}
      {(phase === "print" || phase === "hold") && (
        <motion.div
          className="absolute inset-0 grid place-items-center bg-pine-950/75 text-center text-ivory"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {phase === "print" ? (
            <div className="w-3/4">
              <p className="poster text-xl leading-none">Printing&hellip;</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20">
                <motion.div
                  className="h-full rounded-full bg-gold-300"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: PRINT_MS / 1000, ease: "linear" }}
                />
              </div>
            </div>
          ) : (
            <div>
              <p className="poster text-xl leading-none text-gold-300">Grab your strip!</p>
              <motion.p
                className="mt-1 text-lg leading-none"
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              >
                &darr;
              </motion.p>
            </div>
          )}
        </motion.div>
      )}
      <span className="absolute top-1.5 left-2 flex items-center gap-1 rounded bg-black/45 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-white uppercase">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cranberry-500" />
        {shooting ? `Pose ${shot + 1}/4` : phase === "idle" ? "Ready" : "Your strip"}
      </span>
    </div>
  );
}

/** Stepped keyframes so the paper advances line by line, like a real dye-sub printer. */
const FEED = (() => {
  const y: string[] = [];
  const times: number[] = [];
  const d = 1 / FEED_STEPS;
  for (let k = 0; k < FEED_STEPS; k++) {
    const v = -100 + (100 * k) / FEED_STEPS;
    y.push(`${v}%`, `${v}%`);
    times.push(k * d, k * d + d * 0.55);
  }
  y.push("0%");
  times.push(1);
  return { y, times };
})();

const PALE = "saturate(0.1) brightness(1.35) contrast(0.7)";
const HALF = "saturate(0.55) brightness(1.12) contrast(0.88)";
const FULL = "saturate(1) brightness(1) contrast(1)";

function CandyCane({ side }: { side: "left" | "right" }) {
  return (
    <div
      aria-hidden
      className={`w-3.5 shrink-0 ${side === "left" ? "rounded-l-md" : "rounded-r-md"} bg-[repeating-linear-gradient(45deg,#fbf6ec_0_7px,#c42a45_7px_14px)] shadow-inner`}
    />
  );
}

function Gift({ color, ribbon, w, h }: { color: string; ribbon: string; w: number; h: number }) {
  return (
    <div className="relative" style={{ width: w, height: h }} aria-hidden>
      <div className="absolute inset-0 rounded-sm shadow-md" style={{ background: color }} />
      <div className="absolute inset-y-0 left-1/2 w-2 -translate-x-1/2" style={{ background: ribbon }} />
      <div className="absolute inset-x-0 top-1/3 h-2" style={{ background: ribbon }} />
      <div className="absolute -top-2 left-1/2 h-3 w-6 -translate-x-1/2">
        <span className="absolute left-0 h-3 w-3 rounded-full border-2" style={{ borderColor: ribbon }} />
        <span className="absolute right-0 h-3 w-3 rounded-full border-2" style={{ borderColor: ribbon }} />
      </div>
    </div>
  );
}

export function PhotoBooth() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [shot, setShot] = useState(3);

  // the loop: (idle) → print → hold → take → 4 poses → print → …
  useEffect(() => {
    const ms = { idle: 1300, shoot: SHOT_MS, print: PRINT_MS, hold: HOLD_MS, take: TAKE_MS }[phase];
    const t = window.setTimeout(() => {
      if (phase === "shoot") {
        if (shot < 3) setShot(shot + 1);
        else setPhase("print");
      } else if (phase === "idle") setPhase("print");
      else if (phase === "print") setPhase("hold");
      else if (phase === "hold") setPhase("take");
      else {
        setShot(0);
        setPhase("shoot");
      }
    }, ms);
    return () => window.clearTimeout(t);
  }, [phase, shot]);

  const printing = phase === "print";

  return (
    <div className="relative mx-auto w-[300px] sm:w-[340px]" aria-hidden>
      {/* roof: gable, snow cap, fairy lights and a star */}
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.2 }}
        className="relative z-20"
      >
        <svg viewBox="0 0 340 92" className="block w-full overflow-visible">
          <path d="M6 88 L170 12 L334 88 Z" fill="#a51d38" stroke="#2b201b" strokeWidth="5" strokeLinejoin="round" />
          {/* roof shingles */}
          <path d="M60 70 L280 70 M100 52 L240 52 M136 34 L204 34" stroke="#8c1730" strokeWidth="3" />
          {/* snow resting on the roof, with drips */}
          <path d="M8 84 L170 9 L332 84" fill="none" stroke="#fbf6ec" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          {[
            [40, 72, 5],
            [74, 56, 4],
            [112, 39, 6],
            [146, 24, 4],
            [196, 25, 5],
            [232, 42, 4],
            [266, 57, 6],
            [302, 74, 4],
          ].map(([x, y, r]) => (
            <ellipse key={x} cx={x} cy={y + 4} rx={r * 0.7} ry={r} fill="#fbf6ec" />
          ))}
          {/* fairy-light wire */}
          <path d="M14 86 Q 92 104 170 86 Q 248 104 326 86" fill="none" stroke="#2b201b" strokeWidth="1.5" />
        </svg>
        <div className="absolute inset-x-[14px] top-[84px] flex justify-between px-1">
          {LIGHTS.map((c, i) => (
            <motion.span
              key={i}
              className="block h-3 w-2 rounded-b-full"
              style={{ background: c, marginTop: [6, 11, 14, 15, 13, 15, 14, 11, 6][i] }}
              animate={{ opacity: [0.35, 1, 0.35], boxShadow: [`0 0 0 ${c}`, `0 0 10px ${c}`, `0 0 0 ${c}`] }}
              transition={{ duration: 1.4, repeat: Infinity, delay: (i % 3) * 0.45 }}
            />
          ))}
        </div>
        <motion.svg
          viewBox="0 0 24 24"
          className="absolute -top-5 left-1/2 h-10 w-10 -translate-x-1/2 text-gold-300 drop-shadow-[0_0_10px_rgba(232,207,134,0.9)]"
          animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          <path fill="currentColor" d="M12 2l2.4 5.6L20 8.3l-4.4 3.9 1.3 5.8L12 15l-4.9 3 1.3-5.8L4 8.3l5.6-.7z" />
        </motion.svg>
      </motion.div>

      {/* body */}
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1], delay: 0.05 }}
        className="relative z-10 mx-[18px] -mt-1 flex rounded-b-md border-x-4 border-ink bg-ink shadow-[0_40px_60px_-30px_rgba(43,32,27,0.6)]"
      >
        <CandyCane side="left" />
        <div className="flex-1 bg-ivory px-4 pt-4 pb-3">
          {/* sign */}
          <div className="mx-auto mb-3 w-fit rounded-md bg-pine-800 px-3 py-1.5 text-center shadow-inner ring-2 ring-gold-500">
            <p className="poster text-lg leading-none text-gold-300">Santa&rsquo;s Photobooth</p>
          </div>
          <BoothScreen shot={shot} phase={phase} />
          {/* controls */}
          <div className="mt-3 flex items-center justify-between">
            <span className="font-mono text-[9px] leading-tight tracking-[0.2em] text-ink-soft uppercase">
              4 poses
              <br />1 strip
            </span>
            <motion.span
              className="grid h-11 w-11 place-items-center rounded-full border-4 border-ink bg-cranberry-500 font-mono text-[8px] font-medium tracking-wider text-ivory"
              key={`smile-${phase}-${shot}`}
              animate={phase === "shoot" ? { scale: [1, 1, 0.86, 1] } : { scale: 1 }}
              transition={{ duration: 2.2, times: [0, 0.8, 0.86, 1] }}
            >
              SMILE
            </motion.span>
            <span className="text-right font-mono text-[9px] leading-tight tracking-[0.2em] text-cranberry-600 uppercase">
              Free
              <br />
              cheer
            </span>
          </div>
        </div>
        <CandyCane side="right" />
      </motion.div>

      {/* printer base: the strip feeds out of the slot on its front */}
      <motion.div
        className="relative z-10 mx-2 flex h-9 items-center justify-between rounded-md border-2 border-ink bg-pine-800 px-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.12)]"
        animate={printing ? { x: [0, -0.7, 0.7, -0.4, 0] } : { x: 0 }}
        transition={printing ? { duration: 0.18, repeat: Infinity } : { duration: 0.2 }}
      >
        <span className="font-mono text-[8px] leading-tight tracking-[0.2em] text-gold-300 uppercase">
          Photos
          <br />
          here &darr;
        </span>
        <motion.div
          className="absolute top-[22px] left-1/2 h-[5px] w-[112px] -translate-x-1/2 rounded-full bg-black"
          animate={{
            boxShadow: printing
              ? ["0 0 0px rgba(232,207,134,0)", "0 0 12px rgba(232,207,134,0.95)", "0 0 4px rgba(232,207,134,0.5)"]
              : "0 0 0px rgba(232,207,134,0)",
          }}
          transition={printing ? { duration: 0.6, repeat: Infinity, repeatType: "mirror" } : { duration: 0.4 }}
        />
        <motion.span
          className="h-2 w-2 rounded-full"
          animate={{
            backgroundColor: printing ? ["#e8cf86", "#5a4a1c", "#e8cf86"] : phase === "hold" ? "#7fc8a9" : "#3a2f2a",
          }}
          transition={printing ? { duration: 0.5, repeat: Infinity } : { duration: 0.3 }}
        />
      </motion.div>

      {/* the strip: clipped at the slot so it only exists once it leaves the printer */}
      <div
        className="relative z-20 mx-auto -mt-[12px] w-[96px]"
        style={{ clipPath: "inset(0 -200px -400px -200px)" }}
      >
        <motion.div
          className="origin-top"
          initial={{ y: "-100%", filter: PALE }}
          animate={
            phase === "print"
              ? { y: FEED.y, opacity: 1, x: 0, rotate: 0, filter: [PALE, PALE, HALF] }
              : phase === "hold"
                ? { y: "0%", opacity: 1, x: 0, rotate: [0, 1.6, -1.2, 0.6, 0], filter: FULL }
                : phase === "take"
                  ? { y: "14%", x: 70, rotate: 14, opacity: 0, filter: FULL }
                  : { y: "-100%", opacity: 1, x: 0, rotate: 0, filter: PALE }
          }
          transition={
            phase === "print"
              ? {
                  y: { duration: PRINT_MS / 1000, times: FEED.times, ease: "linear" },
                  filter: { duration: PRINT_MS / 1000, times: [0, 0.35, 1] },
                }
              : phase === "hold"
                ? { rotate: { duration: 2.2, ease: "easeOut" }, filter: { duration: 1.6 } }
                : phase === "take"
                  ? { duration: TAKE_MS / 1000, ease: [0.5, 0, 0.75, 0] }
                  : { duration: 0 }
          }
        >
          <div className="relative border-[3px] border-white bg-white shadow-[0_6px_14px_-4px_rgba(43,32,27,0.45)]">
            <Strip scale={0.25} />
            {/* fresh-print gloss sweeping down the paper */}
            {printing && (
              <motion.div
                className="pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-white/45 to-transparent"
                initial={{ top: "-20%" }}
                animate={{ top: "110%" }}
                transition={{ duration: 1.3, repeat: Infinity, ease: "linear" }}
              />
            )}
          </div>
        </motion.div>
      </div>

      {/* snow and presents at the booth's feet */}
      <div className="pointer-events-none absolute inset-x-0 -bottom-3 h-12">
        <div className="absolute inset-x-[-28px] bottom-0 h-8 rounded-[50%] bg-white shadow-[0_-2px_12px_rgba(255,255,255,0.8)]" />
        <div className="absolute bottom-4 left-6 flex items-end gap-1.5">
          <Gift color="#17523e" ribbon="#e8cf86" w={46} h={40} />
          <Gift color="#c42a45" ribbon="#fbf6ec" w={30} h={26} />
        </div>
        <div className="absolute right-6 bottom-4 flex items-end gap-1.5">
          <Gift color="#fbf6ec" ribbon="#c42a45" w={28} h={30} />
          <Gift color="#e8cf86" ribbon="#a51d38" w={40} h={48} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ticket stub                                                        */
/* ------------------------------------------------------------------ */

const TICKET_TONES = {
  red: { card: "bg-cranberry-500 text-ivory", stub: "bg-cranberry-600", muted: "text-ivory/75", accent: "text-gold-300" },
  green: { card: "bg-pine-700 text-ivory", stub: "bg-pine-800", muted: "text-ivory/75", accent: "text-gold-300" },
  gold: { card: "bg-gold-300 text-ink", stub: "bg-gold-500", muted: "text-ink/70", accent: "text-cranberry-600" },
} as const;

export function Ticket({
  no,
  admit,
  title,
  tag,
  body,
  best,
  tone,
  icon,
}: {
  no: string;
  admit: string;
  title: string;
  tag: string;
  body: string;
  best: string;
  tone: keyof typeof TICKET_TONES;
  icon: React.ReactNode;
}) {
  const t = TICKET_TONES[tone];
  return (
    <div className={`ticket flex h-full overflow-hidden rounded-2xl shadow-card ${t.card}`}>
      <div className={`flex w-14 shrink-0 items-center justify-center ${t.stub}`}>
        <span className="poster -rotate-90 text-xl whitespace-nowrap">{admit}</span>
      </div>
      <div className="relative flex flex-1 flex-col border-l-2 border-dashed border-current/30 p-6 pl-7">
        <div className="flex items-start justify-between gap-3">
          <span className={`font-mono text-xs tracking-[0.2em] uppercase ${t.muted}`}>No. {no}</span>
          <span className={`grid h-10 w-10 place-items-center rounded-full bg-black/10 ${t.accent}`}>{icon}</span>
        </div>
        <h3 className="poster mt-3 text-4xl">{title}</h3>
        <p className={`mt-1 font-mono text-[11px] tracking-[0.18em] uppercase ${t.accent}`}>{tag}</p>
        <p className={`mt-3 flex-1 text-[15px] leading-relaxed ${t.muted}`}>{body}</p>
        <p className="mt-5 border-t border-current/20 pt-3 text-sm">
          <span className={t.muted}>Best for · </span>
          {best}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Film strip (how it works)                                          */
/* ------------------------------------------------------------------ */

function Sprockets() {
  return (
    <div
      aria-hidden
      className="h-3 w-full bg-[repeating-linear-gradient(90deg,transparent_0_10px,#f3ead7_10px_24px,transparent_24px_34px)] opacity-80"
    />
  );
}

export function FilmStrip({ frames }: { frames: { icon: React.ReactNode; title: string; body: string }[] }) {
  return (
    <div className="rounded-xl bg-ink px-3 py-3 shadow-card sm:px-5">
      <Sprockets />
      <ol className="my-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {frames.map((f, i) => (
          <motion.li
            key={f.title}
            initial={{ opacity: 0, filter: "brightness(2.2) saturate(0)" }}
            whileInView={{ opacity: 1, filter: "brightness(1) saturate(1)" }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.9, delay: i * 0.25 }}
            whileHover={{ scale: 1.03 }}
            className="relative rounded-md bg-[#3a2f29] p-5 text-ivory"
          >
            <span className="absolute top-2 right-3 font-mono text-[10px] tracking-widest text-gold-300/80">
              {i + 1}A ▸
            </span>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-cranberry-500 text-ivory">{f.icon}</span>
            <h3 className="poster mt-4 text-2xl">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ivory/70">{f.body}</p>
          </motion.li>
        ))}
      </ol>
      <Sprockets />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Contact sheet (pose packs)                                         */
/* ------------------------------------------------------------------ */

export function ContactSheet({
  packs,
}: {
  packs: { id: string; name: string; blurb: string; emojis: string[] }[];
}) {
  return (
    <div className="rounded-xl bg-[#1f1915] p-4 shadow-card sm:p-6">
      <div className="mb-4 flex items-center justify-between font-mono text-[10px] tracking-[0.25em] text-ivory/50 uppercase">
        <span>Contact sheet · pose packs</span>
        <span>Santa ▸ 2026</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {packs.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className="group relative"
          >
            <div className="relative">
              <div className="grid aspect-square grid-cols-2 gap-1 bg-white p-1.5">
                {p.emojis.map((e, k) => (
                  <span
                    key={k}
                    className="grid place-items-center bg-cream text-2xl transition duration-300 group-hover:scale-110 group-hover:rotate-6"
                    style={{ transitionDelay: `${k * 50}ms` }}
                    aria-hidden
                  >
                    {e}
                  </span>
                ))}
              </div>
              {/* grease-pencil circle around the photo: drawn on the favourite, and on hover */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className={`pointer-events-none absolute -inset-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+0.75rem)] ${i === 0 ? "" : "opacity-0 transition-opacity group-hover:opacity-100"}`}
                aria-hidden
              >
                <motion.path
                  d="M50 3 C 80 2, 97 22, 97 50 C 97 80, 78 97, 48 97 C 18 97, 3 78, 3 50 C 3 22, 22 4, 56 5"
                  fill="none"
                  stroke="#ff5a4e"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: i === 0 ? 0 : 1 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: 0.6 }}
                />
              </svg>
              {i === 0 && (
                <span className="absolute -right-3 -bottom-3 rotate-[-8deg] rounded bg-[#ff5a4e] px-1.5 py-0.5 font-hand text-lg leading-none text-white shadow">
                  fan fave!
                </span>
              )}
            </div>
            <p className="mt-3 font-mono text-[10px] tracking-[0.2em] text-gold-300 uppercase">
              {String(i + 1).padStart(2, "0")} · {p.name}
            </p>
            <p className="text-xs text-ivory/60">{p.blurb}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Clothesline (templates drying)                                     */
/* ------------------------------------------------------------------ */

const SAG = [0, 18, 30, 30, 18, 0];

export function Clothesline({ items }: { items: { id: TemplateId; name: string; tagline: string }[] }) {
  return (
    <div className="-mx-5 -my-4 overflow-x-auto px-5 py-4 pb-10 [scrollbar-width:none] lg:mx-0 lg:my-0 lg:overflow-visible lg:px-0 lg:py-0 lg:pb-6 [&::-webkit-scrollbar]:hidden">
      <div className="relative min-w-[760px]">
        <svg viewBox="0 0 1000 80" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-20 w-full" aria-hidden>
          <path d="M0 6 Q 500 90 1000 6" stroke="#c9a24a" strokeWidth="2.5" fill="none" />
        </svg>
        <div className="relative grid grid-cols-6 gap-4 px-2">
          {items.map((t, i) => (
            <motion.figure
              key={t.id}
              className="origin-top"
              style={{ marginTop: SAG[i] }}
              initial={{ opacity: 0, y: -40, rotate: i % 2 ? 8 : -8 }}
              whileInView={{ opacity: 1, y: 0, rotate: i % 2 ? 2 : -2 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ type: "spring", stiffness: 90, damping: 9, delay: i * 0.12 }}
              whileHover={{ rotate: 0, scale: 1.06, transition: { type: "spring", stiffness: 260, damping: 16 } }}
            >
              {/* wooden peg */}
              <div className="relative z-10 mx-auto h-6 w-3 rounded-sm bg-[#b98a5a] shadow" aria-hidden />
              <div className="-mt-3 border-4 border-white bg-white shadow-xl">
                <Strip template={t.id} names={["Ava", "Sam"]} scale={0.3} />
              </div>
              <figcaption className="mt-3 text-center">
                <span className="block font-poster text-sm font-semibold text-ivory">{t.name}</span>
                <span className="text-xs text-ivory/55">{t.tagline}</span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Receipt (privacy)                                                  */
/* ------------------------------------------------------------------ */

export function Receipt({ lines }: { lines: [string, string][] }) {
  return (
    <div className="mx-auto w-full max-w-sm overflow-hidden">
      <motion.div
        initial={{ y: "-60%", opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }}
        className="receipt-edge rotate-[-1.5deg] bg-white px-7 pt-7 pb-10 font-mono text-[13px] text-ink shadow-card"
      >
        <p className="text-center text-sm font-medium tracking-[0.25em] uppercase">Santa Photobooth</p>
        <p className="mt-1 text-center text-[11px] text-ink-soft">Receipt no. 2026-1225 · Karan Patel NZ</p>
        <div className="my-4 border-t border-dashed border-ink/40" />
        <ul className="space-y-2">
          {lines.map(([k, v]) => (
            <li key={k} className="flex items-baseline gap-2">
              <span className="uppercase">{k}</span>
              <span className="flex-1 translate-y-[-3px] border-b border-dotted border-ink/40" />
              <span className="text-right font-medium uppercase">{v}</span>
            </li>
          ))}
        </ul>
        <div className="my-4 border-t border-dashed border-ink/40" />
        <div className="flex items-baseline justify-between text-base font-medium">
          <span>TOTAL</span>
          <span>$0.00</span>
        </div>
        <p className="mt-4 text-center text-[11px] tracking-[0.2em] text-ink-soft uppercase">Thank you · Merry Christmas</p>
        {/* barcode */}
        <div
          aria-hidden
          className="mx-auto mt-4 h-10 w-48 bg-[repeating-linear-gradient(90deg,#2b201b_0_2px,transparent_2px_4px,#2b201b_4px_5px,transparent_5px_8px,#2b201b_8px_11px,transparent_11px_13px)]"
        />
      </motion.div>
    </div>
  );
}
