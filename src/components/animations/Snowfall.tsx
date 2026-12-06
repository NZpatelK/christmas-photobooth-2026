"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Deterministic pseudo-random so server and client markup match. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  // round so server- and client-rendered style strings are identical
  return Math.round((x - Math.floor(x)) * 1000) / 1000;
}

interface Props {
  count?: number;
  className?: string;
  color?: string;
}

export function Snowfall({ count = 42, className = "", color = "rgba(255,255,255,0.9)" }: Props) {
  const reduce = useReducedMotion();
  const flakes = Array.from({ length: count }, (_, i) => {
    const size = Math.round((2 + rand(i) * 5) * 10) / 10;
    return {
      i,
      left: Math.round(rand(i + 100) * 1000) / 10,
      size,
      delay: -rand(i + 200) * 18,
      duration: 10 + rand(i + 300) * 14,
      drift: (rand(i + 400) - 0.5) * 80,
      crystal: size > 5.6,
      opacity: Math.round((0.35 + rand(i + 500) * 0.6) * 100) / 100,
    };
  });

  if (reduce) return null;

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {flakes.map((f) => (
        <motion.div
          key={f.i}
          className="absolute top-0"
          style={{ left: `${f.left}%`, opacity: f.opacity }}
          initial={{ y: "-5vh", x: 0, rotate: 0 }}
          animate={{ y: "105vh", x: [0, f.drift, -f.drift / 2, 0], rotate: f.crystal ? 360 : 0 }}
          transition={{
            duration: f.duration,
            delay: f.delay,
            repeat: Infinity,
            ease: "linear",
            x: { duration: f.duration, repeat: Infinity, ease: "easeInOut", delay: f.delay },
          }}
        >
          {f.crystal ? (
            <svg width={Math.round(f.size * 24) / 10} height={Math.round(f.size * 24) / 10} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round">
              <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2" />
            </svg>
          ) : (
            <div className="rounded-full blur-[0.5px]" style={{ width: f.size, height: f.size, background: color }} />
          )}
        </motion.div>
      ))}
    </div>
  );
}
