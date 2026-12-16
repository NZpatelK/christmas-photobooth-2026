"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BellRing, Clock, Snowflake, Trash2 } from "lucide-react";
import { CLOSES_AT, formatClosing, formatMoment, isClosed } from "@/lib/season";

/** Times are shown in the viewer's own time zone, so render them only after mount (no hydration mismatch). */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** The final stretch: the last 24 hours before closing. */
const FINAL_HOURS_MS = 24 * 60 * 60 * 1000;

/** Milliseconds until closing, ticking (every second in the last hour). null before mount. */
export function useTimeLeft() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let t = 0;
    const tick = () => {
      const ms = CLOSES_AT.getTime() - Date.now();
      setLeft(ms);
      t = window.setTimeout(tick, ms < 60 * 60 * 1000 ? 1000 : 30_000);
    };
    tick();
    return () => window.clearTimeout(t);
  }, []);
  return left;
}

export function isFinalStretch(left: number | null): left is number {
  return left !== null && left > 0 && left <= FINAL_HOURS_MS;
}

/** "5h 12m", or "12:04" in the last hour. */
export function formatLeft(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

/** Slim reminder at the top of every page: the booth closes and wipes everything on 17 December. */
export function ClosingBanner() {
  const mounted = useMounted();
  const left = useTimeLeft();
  if (mounted && isClosed()) return null; // the closed page says it all
  if (isFinalStretch(left)) {
    return (
      <div
        role="status"
        className="relative z-40 bg-cranberry-600 px-4 py-2 text-center text-[13px] leading-snug text-ivory sm:text-sm"
      >
        <BellRing className="mr-1.5 inline h-4 w-4 -translate-y-px animate-pulse text-gold-300" />
        <strong className="font-semibold">Sorry for the short notice: we&rsquo;re closing early, tonight!</strong>{" "}
        🙏 The booth closes in{" "}
        <strong className="font-mono font-semibold text-gold-300 tabular-nums">{formatLeft(left)}</strong> and every
        photo will be wiped — <strong className="font-semibold">download your photo strips now.</strong>
      </div>
    );
  }
  return (
    <div className="relative z-40 bg-pine-950 px-4 py-1.5 text-center text-[12px] leading-snug text-ivory/85 sm:text-[13px]">
      <Snowflake className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px text-gold-300" />
      Santa&rsquo;s photobooth closes at midnight on 17 December
      {mounted && <span className="text-ivory/60"> ({formatClosing()} your time)</span>} —{" "}
      <strong className="font-semibold text-gold-300">every photo and all data will be wiped</strong> straight after.
    </div>
  );
}

/**
 * Shown once a photoshoot is complete: when its photos will be deleted
 * (24 hours after completion, or at the closing if that comes first).
 */
export function DeletionNotice({
  completedAt,
  expiresAt,
  className = "",
  tone = "light",
}: {
  completedAt: string | null;
  expiresAt: string;
  className?: string;
  tone?: "light" | "dark";
}) {
  const mounted = useMounted();
  const closingFirst = new Date(expiresAt).getTime() >= CLOSES_AT.getTime() - 1000;
  const dark = tone === "dark";
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-left text-sm ${
        dark ? "border-gold-300/30 bg-black/20 text-ivory/85" : "border-cranberry-500/25 bg-cranberry-500/5 text-ink"
      } ${className}`}
    >
      <Clock className={`mt-0.5 h-4 w-4 shrink-0 ${dark ? "text-gold-300" : "text-cranberry-600"}`} />
      <p>
        <strong>Download your strip soon.</strong>{" "}
        {closingFirst
          ? "For your privacy, all your photos are deleted when the booth closes at midnight on 17 December"
          : completedAt
            ? "For your privacy, all your photos are deleted 24 hours after the photoshoot is complete"
            : "For your privacy, unfinished photoshoots are deleted 7 days after they start"}
        {mounted ? (
          <>
            {" "}— on <strong>{formatMoment(expiresAt)}</strong>.
          </>
        ) : (
          "."
        )}{" "}
        After that they can&rsquo;t be recovered.
      </p>
    </div>
  );
}

/** The data promise, shown before anyone takes a photo. */
export function PrivacyPromise({ className = "" }: { className?: string }) {
  const mounted = useMounted();
  return (
    <ul className={`space-y-1.5 text-xs text-ink-soft ${className}`}>
      <li className="flex gap-2">
        <Trash2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cranberry-600" />
        <span>
          Your photos are private and <strong>deleted 24 hours after you finish</strong> (unfinished photoshoots after
          7 days). You can delete them sooner any time.
        </span>
      </li>
      <li className="flex gap-2">
        <Snowflake className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine-700" />
        <span>
          The booth closes at <strong>midnight on 17 December</strong>
          {mounted && ` (${formatClosing()} your time)`} and everything is wiped.
        </span>
      </li>
    </ul>
  );
}

/** After the closing moment the whole site becomes a goodbye page. The API refuses everything too. */
/**
 * A wooden shop sign hanging from two strings, gently swinging. Shown on the
 * home page in the final 24 hours, and on the closed page.
 */
export function HangingSign({ title, sub, closed = false }: { title: string; sub: string; closed?: boolean }) {
  return (
    <motion.div
      initial={{ rotate: -6 }}
      animate={{ rotate: [-4, 3, -2, 1.5, -1] }}
      transition={{ duration: 6, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
      className="relative mx-auto w-fit origin-top pt-12"
      aria-label={`${title}. ${sub}`}
      role="img"
    >
      {/* hook and strings */}
      <span aria-hidden className="absolute top-0 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-gold-300 shadow" />
      <svg aria-hidden className="absolute top-1.5 left-0 h-12 w-full" viewBox="0 0 100 48" preserveAspectRatio="none">
        <path d="M50 0 L12 48 M50 0 L88 48" stroke="#e8cf86" strokeWidth="1.2" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
      <div
        className={`relative rounded-2xl border-4 px-8 py-4 text-center shadow-[0_20px_40px_-15px_rgba(0,0,0,0.7)] ${
          closed ? "border-gold-500 bg-cranberry-600 text-ivory" : "border-cranberry-600 bg-ivory text-cranberry-700"
        }`}
      >
        {/* screws */}
        <span aria-hidden className="absolute top-2 left-3 h-1.5 w-1.5 rounded-full bg-gold-500" />
        <span aria-hidden className="absolute top-2 right-3 h-1.5 w-1.5 rounded-full bg-gold-500" />
        <p className="font-display text-3xl font-semibold tracking-[0.12em] uppercase sm:text-4xl">{title}</p>
        <p className={`mt-1 font-script text-xl ${closed ? "text-gold-300" : "text-pine-800"}`}>{sub}</p>
      </div>
    </motion.div>
  );
}

/** A short handwritten note from Karan: sorry for closing the booth early. */
export function ApologyNote({ className = "" }: { className?: string }) {
  return (
    <figure
      className={`relative rotate-2 rounded-md bg-[#fffaf0] px-6 pt-6 pb-4 text-left text-[15px] leading-relaxed text-ink shadow-[0_18px_40px_-18px_rgba(0,0,0,0.55)] ${className}`}
      style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, rgba(165,29,56,0.12) 27px 28px)" }}
    >
      <span aria-hidden className="absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-3 bg-gold-300/80" />
      <blockquote>
        I&rsquo;m so sorry for closing the booth early, and for the short notice. 🙏 Don&rsquo;t worry: all your
        photos and data will be wiped by tomorrow. Thank you for all your love and support! ❤️
      </blockquote>
      <figcaption className="mt-1 text-right font-script text-2xl text-cranberry-600">— Karan</figcaption>
    </figure>
  );
}

/** Home page: "Closing soon" sign with the countdown and an apology note, in the final 24 hours only. */
export function ClosingSoonSign() {
  const left = useTimeLeft();
  if (!isFinalStretch(left)) return null;
  return (
    <div className="mb-10 flex flex-col items-center gap-7">
      <HangingSign title="Closing soon" sub={`last photos — ${formatLeft(left)} left`} />
      <ApologyNote className="max-w-md" />
    </div>
  );
}

export function ClosedGate({ children }: { children: React.ReactNode }) {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const check = () => setClosed(isClosed());
    check();
    const t = window.setInterval(check, 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (!closed) return <>{children}</>;
  return (
    <main className="grid flex-1 place-items-center bg-pine-950 px-6 py-24 text-center text-ivory">
      <div className="max-w-lg">
        <HangingSign title="Closed" sub="see you next Christmas" closed />
        <h1 className="mt-10 font-display text-4xl">Santa Photobooth has closed for the season</h1>
        <p className="mt-4 text-ivory/75">
          Santa packed up the booth at midnight on 17 December. As promised, every photo and all data has been wiped
          for good.
        </p>
        <p className="mt-4 text-ivory/75">
          I&rsquo;m sorry for closing earlier than planned, and thank you so much to everyone who stopped by for a
          photo. ❤️ <span className="font-script text-2xl text-gold-300">— Karan</span>
        </p>
        <p className="mt-6 font-script text-3xl text-gold-300">Thank you &amp; Merry Christmas!</p>
        <Snowflake className="mx-auto mt-6 h-8 w-8 text-gold-300/60" />
      </div>
    </main>
  );
}
