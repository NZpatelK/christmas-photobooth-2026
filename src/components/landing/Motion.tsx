"use client";

import { MotionConfig, motion, type Variants } from "framer-motion";

/*
 * Small animation building blocks for the home page. Everything plays once,
 * as it scrolls into view, and respects the visitor's "reduce motion" setting.
 */

const EASE = [0.2, 0.8, 0.2, 1] as const;

type Tag = "div" | "ul" | "ol" | "li" | "article" | "section" | "p" | "span";
const M = {
  div: motion.div,
  ul: motion.ul,
  ol: motion.ol,
  li: motion.li,
  article: motion.article,
  section: motion.section,
  p: motion.p,
  span: motion.span,
} as const;

/** Wrap the page once so reduced-motion users get instant, still content. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

type From = "up" | "down" | "left" | "right" | "zoom";
const offset = (from: From, d = 36) =>
  from === "up"
    ? { y: d }
    : from === "down"
      ? { y: -d }
      : from === "left"
        ? { x: -d }
        : from === "right"
          ? { x: d }
          : { scale: 0.92 };

/** Fade + slide (or zoom) in when scrolled into view. */
export function Reveal({
  children,
  from = "up",
  delay = 0,
  as = "div",
  className,
}: {
  children: React.ReactNode;
  from?: From;
  delay?: number;
  as?: Tag;
  className?: string;
}) {
  const C = M[as];
  return (
    <C
      className={className}
      initial={{ opacity: 0, ...offset(from) }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      {children}
    </C>
  );
}

const group: Variants = {
  hidden: {},
  show: (gap: number = 0.12) => ({ transition: { staggerChildren: gap, delayChildren: 0.05 } }),
};

const item: Variants = {
  hidden: (from: From = "up") => ({ opacity: 0, ...offset(from, 40) }),
  show: { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, transition: { duration: 0.65, ease: EASE } },
};

/** A grid or list whose children (StaggerItem) appear one after another. */
export function Stagger({
  children,
  as = "div",
  gap = 0.12,
  onLoad = false,
  className,
}: {
  children: React.ReactNode;
  as?: Tag;
  gap?: number;
  /** play on page load instead of on scroll */
  onLoad?: boolean;
  className?: string;
}) {
  const C = M[as];
  return (
    <C
      className={className}
      variants={group}
      custom={gap}
      initial="hidden"
      {...(onLoad ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.2 } })}
    >
      {children}
    </C>
  );
}

export function StaggerItem({
  children,
  as = "div",
  from = "up",
  hover = false,
  className,
  style,
}: {
  children: React.ReactNode;
  as?: Tag;
  from?: From;
  /** lift gently on hover */
  hover?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const C = M[as];
  return (
    <C
      className={className}
      style={style}
      variants={item}
      custom={from}
      whileHover={hover ? { y: -6, transition: { type: "spring", stiffness: 300, damping: 18 } } : undefined}
    >
      {children}
    </C>
  );
}

/** Headline that rises in word by word. */
export function WordsIn({
  text,
  className,
  wordClassName,
  delay = 0,
}: {
  text: string;
  className?: string;
  /** classes for each word (e.g. a gradient text effect) */
  wordClassName?: string;
  delay?: number;
}) {
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className={`inline-block ${wordClassName ?? ""}`}
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: delay + i * 0.09 }}
          >
            {w}
            {" "}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Icon tile that wiggles when its card is hovered, and pops in on view. */
export function PopIcon({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.span
      className={className}
      initial={{ scale: 0, rotate: -30 }}
      whileInView={{ scale: 1, rotate: 0 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.2 }}
      whileHover={{ rotate: [0, -12, 10, -6, 0], transition: { duration: 0.6 } }}
    >
      {children}
    </motion.span>
  );
}

/** A festive ticker that scrolls endlessly between sections. */
export function Ticker({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="relative overflow-hidden bg-ink py-4 text-ivory" aria-hidden>
      <motion.div
        className="flex w-max gap-10 whitespace-nowrap"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 30, ease: "linear", repeat: Infinity }}
      >
        {row.map((t, i) => (
          <span key={i} className="poster flex items-center gap-10 text-3xl">
            {t}
            <span className={i % 2 ? "text-gold-300" : "text-cranberry-500"}>★</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/** Christmas baubles hanging from the top of the hero, swinging gently. */
export function HangingBaubles() {
  const baubles = [
    { left: "1.2%", len: 150, color: "#c42a45", size: 24, delay: 0 },
    { left: "3.6%", len: 230, color: "#e8cf86", size: 18, delay: 0.6 },
    { left: "95.2%", len: 200, color: "#1f6b4a", size: 22, delay: 0.3 },
    { left: "97.6%", len: 130, color: "#c42a45", size: 18, delay: 0.9 },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-0 hidden h-72 xl:block">
      {baubles.map((b, i) => (
        <motion.div
          key={i}
          className="absolute top-0 origin-top"
          style={{ left: b.left }}
          initial={{ y: -200 }}
          animate={{ y: 0, rotate: [-6, 6] }}
          transition={{
            y: { type: "spring", stiffness: 60, damping: 9, delay: 0.4 + b.delay },
            rotate: { duration: 3 + i * 0.4, repeat: Infinity, repeatType: "mirror", ease: "easeInOut", delay: b.delay },
          }}
        >
          <div className="mx-auto w-px bg-gold-300/60" style={{ height: b.len }} />
          <div className="mx-auto -mt-0.5 h-2 w-2.5 rounded-sm bg-gold-300" />
          <div
            className="rounded-full shadow-[inset_-4px_-6px_10px_rgba(0,0,0,0.35),0_0_18px_rgba(232,207,134,0.25)]"
            style={{
              width: b.size,
              height: b.size,
              background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.7), ${b.color} 45%)`,
            }}
          />
        </motion.div>
      ))}
    </div>
  );
}

/** A hand-drawn red underline that draws itself in. */
export function Squiggle({ delay = 1 }: { delay?: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 20"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -bottom-2 left-0 h-[0.18em] w-full"
    >
      <motion.path
        d="M3 13 C 40 4, 70 18, 110 10 S 180 4, 220 12 S 280 8, 297 6"
        fill="none"
        stroke="#c42a45"
        strokeWidth="5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, ease: "easeInOut", delay }}
      />
    </svg>
  );
}
