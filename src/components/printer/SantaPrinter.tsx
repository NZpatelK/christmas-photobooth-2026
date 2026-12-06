"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Snowfall } from "@/components/animations/Snowfall";
import { useSound } from "@/components/shared/SoundProvider";

type Stage = "travel" | "printer" | "warming" | "printing" | "cut" | "reveal";

const PRINT_SECONDS = 6.4;
const TIMELINE: [Stage, number][] = [
  ["travel", 0],
  ["printer", 1600],
  ["warming", 2700],
  ["printing", 4100],
  ["cut", 4100 + PRINT_SECONDS * 1000 + 200],
  ["reveal", 4100 + PRINT_SECONDS * 1000 + 1300],
];

/**
 * Paper feed keyframes: a real printer advances the paper line by line, so
 * the strip moves out in small steps with a pause between each one.
 */
const FEED_STEPS = 18;
const FEED = (() => {
  const y: string[] = ["-100%"];
  const times: number[] = [0];
  for (let i = 1; i <= FEED_STEPS; i++) {
    const prev = -100 + (100 * (i - 1)) / FEED_STEPS;
    const next = -100 + (100 * i) / FEED_STEPS;
    y.push(`${prev}%`, `${next}%`);
    times.push((i - 1 + 0.45) / FEED_STEPS, i / FEED_STEPS); // hold (printing a band), then advance
  }
  return { y, times };
})();

interface Props {
  stripUrl: string;
  /** height / width of the strip image */
  aspect: number;
  children?: React.ReactNode; // final actions, shown after the reveal
}

const BULBS = ["#e8cf86", "#ec8a99", "#7fc8a9", "#f4a259", "#bfe3ff"];

const CAPTIONS: Record<Stage, string> = {
  travel: "Off to Santa's workshop…",
  printer: "The magical printer awakens…",
  warming: "Warming up with a little Christmas spirit…",
  printing: "Printing your memories…",
  cut: "Snip! Fresh off the press…",
  reveal: "",
};

/**
 * Santa's Magical Photo Printer — the strip travels into the workshop, the
 * printer lights up and rings its bells, then the paper feeds out of the
 * slot line by line while the colours develop. It is cut, sways for a moment,
 * and is lifted out for the reveal.
 */
export function SantaPrinter({ stripUrl, aspect, children }: Props) {
  const [stage, setStage] = useState<Stage>("travel");
  const { play } = useSound();
  const idx = TIMELINE.findIndex(([s]) => s === stage);
  const at = (s: Stage) => idx >= TIMELINE.findIndex(([x]) => x === s);

  useEffect(() => {
    const timers = TIMELINE.slice(1).map(([s, ms]) =>
      window.setTimeout(() => {
        setStage(s);
        if (s === "warming") play("bells");
        if (s === "printing") play("printer", PRINT_SECONDS);
        if (s === "cut") play("shutter");
        if (s === "reveal") play("chime");
      }, ms),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [play]);

  // paper hanging out of the printer: fit under the printer on screen
  const paperW = `min(240px, calc((100svh - 330px) / ${aspect}))`;
  const paperH = `calc(${paperW} * ${aspect})`;
  // revealed strip: larger, centred
  const revealW = `min(300px, calc((100svh - 300px) / ${aspect}))`;

  return (
    <div className="night relative min-h-[100svh] overflow-hidden text-ivory">
      <Snowfall count={at("reveal") ? 60 : 30} />
      {/* warm workshop glow */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_100%,rgba(232,207,134,0.25),transparent_70%)]"
      />

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-3xl flex-col items-center px-5 pt-8 pb-16">
        <AnimatePresence mode="wait">
          <motion.p
            key={stage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`h-8 text-center font-script text-2xl text-gold-300 ${at("reveal") ? "mb-2" : "mb-16"}`}
            aria-live="polite"
          >
            {CAPTIONS[stage]}
          </motion.p>
        </AnimatePresence>

        {/* -------- Stage 1: the workshop and the travelling strip -------- */}
        <AnimatePresence>
          {stage === "travel" && (
            <motion.div
              key="workshop"
              exit={{ opacity: 0, scale: 0.85, y: -30 }}
              transition={{ duration: 0.45 }}
              className="absolute top-28 left-1/2 -ml-40 h-80 w-80"
            >
              <Workshop />
              <motion.img
                src={stripUrl}
                alt=""
                initial={{
                  x: -180,
                  y: -160,
                  scale: 1,
                  rotate: -14,
                  opacity: 1,
                }}
                animate={{
                  x: 0,
                  y: 70,
                  scale: 0.12,
                  rotate: 0,
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 1.3, ease: [0.5, 0, 0.2, 1] }}
                className="absolute top-0 left-1/2 w-40 -translate-x-1/2 rounded shadow-2xl"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* -------- Stages 2-5: the printer, then (once it has gone) the reveal -------- */}
        <AnimatePresence mode="wait">
          {at("printer") && !at("reveal") && (
            <motion.div
              key="printer"
              initial={{ y: 80, opacity: 0, scale: 0.85 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{
                y: 60,
                opacity: 0,
                scale: 0.96,
                transition: { duration: 0.45, ease: "easeIn" },
              }}
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 14,
                delay: 0.45,
              }}
              className="relative"
              // reserve room below the printer for the hanging paper
              style={{ paddingBottom: `calc(${paperH} - 40px)` }}
            >
              <Printer lit={at("warming")} printing={stage === "printing"}>
                {at("printing") && (
                  <Paper
                    src={stripUrl}
                    width={paperW}
                    height={paperH}
                    printing={stage === "printing"}
                    cut={stage === "cut"}
                  />
                )}
              </Printer>
              {stage === "printing" && <Sparkles />}
            </motion.div>
          )}

          {/* -------- Stage 6: reveal -------- */}
          {stage === "reveal" && (
            <motion.div
              key="reveal"
              className="relative z-30 flex flex-col items-center text-center"
            >
              <motion.img
                src={stripUrl}
                alt="Your Christmas photo strip"
                initial={{ opacity: 0, y: -70, scale: 0.9, rotate: -3 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 90, damping: 15 }}
                className="block rounded-sm shadow-[0_30px_60px_-15px_rgba(0,0,0,0.75)]"
                style={{ width: revealW }}
              />
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9, duration: 0.6 }}
                className="relative mt-8 flex flex-col items-center"
              >
                <BurstStars />
                <h2 className="font-display text-4xl leading-tight font-medium sm:text-5xl">
                  Your Christmas memories{" "}
                  <span className="gold-text italic">are ready!</span>
                </h2>
                <div className="mt-7">{children}</div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * The strip coming out of the slot. Its top edge stays hidden inside the slot
 * (overflow-hidden starts exactly at the slot line), so the leading edge is
 * what emerges first — just like a real photo printer.
 */
function Paper({
  src,
  width,
  height,
  printing,
  cut,
}: {
  src: string;
  width: string;
  height: string;
  printing: boolean;
  cut: boolean;
}) {
  return (
    <motion.div
      className="absolute top-1/2 left-1/2 z-30 origin-top"
      style={{ width, height, x: "-50%" }}
      animate={
        cut ? { y: [0, 14, 10], rotate: [0, 2.2, -1.6, 0.9, 0] } : { y: 0 }
      }
      transition={cut ? { duration: 1.1, ease: "easeOut" } : undefined}
    >
      <div className="h-full w-full overflow-hidden">
        <motion.div
          className="relative h-full w-full"
          initial={{ y: "-100%" }}
          animate={{ y: FEED.y }}
          transition={{
            duration: PRINT_SECONDS,
            times: FEED.times,
            ease: "linear",
          }}
        >
          <motion.img
            src={src}
            alt=""
            className="block h-full w-full shadow-[0_18px_30px_-12px_rgba(0,0,0,0.7)]"
            // freshly printed colours start pale and develop to full strength
            initial={{ filter: "saturate(0.15) brightness(1.2) contrast(0.8)" }}
            animate={{ filter: "saturate(1) brightness(1) contrast(1)" }}
            transition={{ duration: PRINT_SECONDS + 1, ease: "easeOut" }}
          />
          {/* glossy sheen sweeping across the finished print */}
          {cut && (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,255,255,0.55)_50%,transparent_65%)]"
              initial={{ x: "-120%" }}
              animate={{ x: "120%" }}
              transition={{ duration: 0.9, ease: "easeInOut" }}
            />
          )}
        </motion.div>
      </div>
      {/* the print head's glow right at the slot while it works */}
      {printing && (
        <motion.div
          aria-hidden
          className="absolute -top-1 left-0 h-2 w-full rounded-full bg-gold-300/70 blur-[3px]"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{
            duration: PRINT_SECONDS / FEED_STEPS,
            repeat: Infinity,
          }}
        />
      )}
    </motion.div>
  );
}

function Workshop() {
  return (
    <svg viewBox="0 0 320 320" className="h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="roof" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8c1730" />
          <stop offset="1" stopColor="#5e0f20" />
        </linearGradient>
        <radialGradient id="window" cx="0.5" cy="0.5" r="0.6">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset="1" stopColor="#e8a94a" />
        </radialGradient>
      </defs>
      {/* ground */}
      <ellipse
        cx="160"
        cy="300"
        rx="150"
        ry="18"
        fill="#f4f8fb"
        opacity="0.9"
      />
      {/* chimney */}
      <rect x="210" y="58" width="30" height="60" fill="#7c2b25" />
      <rect x="205" y="52" width="40" height="12" rx="4" fill="#fbf6ec" />
      {/* house */}
      <rect x="60" y="140" width="200" height="155" rx="6" fill="#6b3a26" />
      <path d="M40 150 L160 60 L280 150 Z" fill="url(#roof)" />
      <path
        d="M40 150 Q 60 138 80 150 Q 100 140 120 150 Q 140 138 160 150 Q 180 140 200 150 Q 220 138 240 150 Q 260 140 280 150 L 280 158 L 40 158 Z"
        fill="#fbf6ec"
      />
      {/* windows */}
      <rect x="80" y="175" width="44" height="40" rx="4" fill="url(#window)" />
      <rect x="196" y="175" width="44" height="40" rx="4" fill="url(#window)" />
      <path
        d="M102 175v40M80 195h44M218 175v40M196 195h44"
        stroke="#6b3a26"
        strokeWidth="3"
      />
      {/* door — glows as the strip flies in */}
      <motion.rect
        x="137"
        y="215"
        width="46"
        height="80"
        rx="22"
        fill="#3a1f14"
        animate={{ fill: ["#3a1f14", "#3a1f14", "#ffd98a", "#3a1f14"] }}
        transition={{ duration: 1.5, times: [0, 0.7, 0.85, 1] }}
      />
      <circle cx="173" cy="258" r="3" fill="#e8cf86" />
      {/* wreath */}
      <circle
        cx="160"
        cy="105"
        r="14"
        fill="none"
        stroke="#1f6b4a"
        strokeWidth="7"
      />
      <circle cx="160" cy="118" r="4" fill="#c42a45" />
      {/* sign */}
      <rect
        x="95"
        y="232"
        width="34"
        height="18"
        rx="3"
        fill="#fbf6ec"
        transform="rotate(-6 112 241)"
      />
      <text
        x="112"
        y="245"
        textAnchor="middle"
        fontSize="7"
        fill="#8c1730"
        transform="rotate(-6 112 241)"
        fontFamily="serif"
      >
        NORTH
      </text>
    </svg>
  );
}

function Printer({
  lit,
  printing,
  children,
}: {
  lit: boolean;
  printing: boolean;
  children?: React.ReactNode;
}) {
  return (
    <motion.div
      animate={printing ? { x: [0, -1, 1, -0.5, 0.5, 0] } : { x: 0 }}
      transition={
        printing
          ? { duration: PRINT_SECONDS / FEED_STEPS, repeat: Infinity }
          : undefined
      }
      className="relative w-[300px] sm:w-[340px]"
    >
      {/* star topper */}
      <motion.svg
        viewBox="0 0 24 24"
        className="absolute -top-14 left-1/2 h-12 w-12 -translate-x-1/2 text-gold-300"
        animate={
          lit
            ? {
                rotate: 360,
                filter: [
                  "drop-shadow(0 0 0px #e8cf86)",
                  "drop-shadow(0 0 14px #e8cf86)",
                ],
              }
            : { rotate: 0 }
        }
        transition={{
          rotate: { duration: 8, repeat: Infinity, ease: "linear" },
          filter: { duration: 1, repeat: Infinity, repeatType: "reverse" },
        }}
        aria-hidden
      >
        <path
          fill="currentColor"
          d="M12 2l2.4 5.6L20 8.3l-4.4 3.9 1.3 5.8L12 15l-4.9 3 1.3-5.8L4 8.3l5.6-.7z"
        />
      </motion.svg>

      {/* chimney with puffs */}
      <div className="absolute -top-8 right-10 h-10 w-8 rounded-t bg-[#7c2b25]">
        <div className="absolute -top-1 -left-1 h-3 w-10 rounded bg-ivory" />
        {printing &&
          [0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute -top-4 left-1 block h-6 w-6 rounded-full bg-white/80 blur-[1px]"
              animate={{
                y: [-4, -70],
                x: [0, 14 + i * 4],
                scale: [0.6, 1.8],
                opacity: [0.9, 0],
              }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                delay: i * 0.6,
                ease: "easeOut",
              }}
            />
          ))}
      </div>

      {/* candy-cane pipes */}
      <div className="absolute top-10 -left-5 h-24 w-5 rounded-l-full bg-[repeating-linear-gradient(45deg,#fbf6ec_0_8px,#c42a45_8px_16px)]" />
      <div className="absolute top-10 -right-5 h-24 w-5 rounded-r-full bg-[repeating-linear-gradient(-45deg,#fbf6ec_0_8px,#c42a45_8px_16px)]" />

      {/* body (no overflow clipping, so the paper can hang out of the slot) */}
      <div className="relative rounded-[28px] border-4 border-gold-500 bg-gradient-to-b from-cranberry-500 to-cranberry-700 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
        <div className="h-5 overflow-hidden rounded-t-[24px] bg-[repeating-linear-gradient(90deg,#fbf6ec_0_14px,#17523e_14px_28px)] opacity-90" />
        <div className="flex items-center justify-between gap-3 px-5 pt-4">
          {/* gauge */}
          <div className="relative h-14 w-14 rounded-full border-4 border-gold-300 bg-ivory">
            <motion.div
              className="absolute bottom-1/2 left-1/2 h-5 w-[3px] origin-bottom -translate-x-1/2 rounded bg-cranberry-700"
              animate={{
                rotate: lit ? (printing ? [40, 70, 50, 75] : 60) : -60,
              }}
              transition={{
                duration: printing ? 0.6 : 1.2,
                repeat: printing ? Infinity : 0,
                repeatType: "reverse",
              }}
            />
            <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-1/2 rounded-full bg-cranberry-700" />
            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 text-[7px] font-bold text-pine-800">
              JOY
            </span>
          </div>
          {/* name plate */}
          <div className="flex-1 rounded-xl border border-gold-300/60 bg-pine-900/70 px-3 py-2 text-center">
            <p className="font-script text-lg leading-none text-gold-300">
              Santa&rsquo;s Magical
            </p>
            <p className="mt-0.5 text-[10px] font-semibold tracking-[0.25em] text-ivory/90 uppercase">
              Photo Printer
            </p>
          </div>
        </div>
        {/* bulbs: chase while printing */}
        <div className="flex justify-center gap-3 px-5 pt-3">
          {BULBS.map((c, i) => (
            <motion.span
              key={c + i}
              className="block h-4 w-4 rounded-full border border-black/20"
              style={{ background: c }}
              animate={
                lit
                  ? {
                      opacity: [0.35, 1, 0.35],
                      boxShadow: [
                        `0 0 0px ${c}`,
                        `0 0 14px 3px ${c}`,
                        `0 0 0px ${c}`,
                      ],
                    }
                  : { opacity: 0.25 }
              }
              transition={{
                duration: printing ? 0.6 : 1,
                repeat: lit ? Infinity : 0,
                delay: i * (printing ? 0.12 : 0.16),
              }}
            />
          ))}
        </div>
        {/* output slot — the paper is anchored to its centre line */}
        <div className="relative mx-auto mt-4 mb-5 h-3.5 w-[80%]">
          {children}
          {/* the slot opening and its front lip sit in front of the paper's top edge */}
          <div className="absolute inset-0 z-40 rounded-full bg-black/85 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]" />
          <div className="absolute inset-x-0 top-1/2 z-40 h-[3px] rounded-full bg-gold-300/70" />
        </div>
      </div>
      {/* feet */}
      <div className="flex justify-between px-10">
        <span className="h-3 w-10 rounded-b-lg bg-gold-600" />
        <span className="h-3 w-10 rounded-b-lg bg-gold-600" />
      </div>
    </motion.div>
  );
}

function Sparkles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-30">
      {Array.from({ length: 14 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute text-gold-300"
          style={{
            left: `${10 + ((i * 37) % 80)}%`,
            top: `${30 + ((i * 23) % 60)}%`,
          }}
          animate={{ scale: [0, 1, 0], rotate: [0, 90], opacity: [0, 1, 0] }}
          transition={{
            duration: 1.4,
            repeat: Infinity,
            delay: (i % 7) * 0.25,
          }}
        >
          ✦
        </motion.span>
      ))}
    </div>
  );
}

function BurstStars() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute text-xl text-gold-300"
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
            animate={{
              x: Math.cos(a) * 260,
              y: Math.sin(a) * 200,
              opacity: 0,
              scale: 1.2,
            }}
            transition={{ duration: 1.6, ease: "easeOut" }}
          >
            {i % 3 === 0 ? "❄" : "✦"}
          </motion.span>
        );
      })}
    </div>
  );
}
