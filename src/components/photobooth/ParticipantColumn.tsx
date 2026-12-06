"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { PHOTOS_PER_PERSON } from "@/types/booth";
import { PhotoSlot, type SlotStatus } from "./PhotoSlot";

export interface ColumnSlot {
  url: string | null;
  status: SlotStatus;
}

interface Props {
  side: "you" | "them";
  name: string;
  roleLabel: string;
  slots: ColumnSlot[];
  complete: boolean;
  activeSlot?: number | null;
  onSelectSlot?: (i: number) => void;
  onRetrySlot?: (i: number) => void;
  children?: ReactNode;
  /** content shown instead of slots (e.g. waiting state) */
  placeholder?: ReactNode;
  /** column spans the full width: show photos in one row of four */
  wide?: boolean;
}

export function ParticipantColumn({
  side,
  name,
  roleLabel,
  slots,
  complete,
  activeSlot,
  onSelectSlot,
  onRetrySlot,
  children,
  placeholder,
  wide,
}: Props) {
  const done = slots.filter((s) => s.status === "done").length;
  const you = side === "you";
  return (
    <section
      aria-label={`${roleLabel}: ${name}`}
      className={`relative rounded-[28px] border p-4 shadow-card sm:p-6 ${
        you ? "border-cranberry-500/20 bg-white/80" : "border-pine-700/20 bg-pine-800/[0.04]"
      }`}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg text-ivory ${
              you ? "bg-cranberry-600" : "bg-pine-700"
            }`}
          >
            {(name || "?").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className={`text-[11px] font-semibold tracking-[0.2em] uppercase ${you ? "text-cranberry-600" : "text-pine-700"}`}>
              {roleLabel}
            </p>
            <h2 className="truncate font-display text-xl text-pine-900">{name || "Your Christmas partner"}</h2>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2" aria-label={`${done} of ${PHOTOS_PER_PERSON} photos`}>
          <div className="flex gap-1">
            {Array.from({ length: PHOTOS_PER_PERSON }, (_, i) => (
              <motion.span
                key={i}
                animate={{ scale: i < done ? 1 : 0.8 }}
                className={`h-2 w-5 rounded-full ${i < done ? (you ? "bg-cranberry-500" : "bg-pine-600") : "bg-ink/10"}`}
              />
            ))}
          </div>
          <span className="w-8 text-right text-sm font-medium text-ink-soft tabular-nums">
            {complete ? "✓" : `${done}/${PHOTOS_PER_PERSON}`}
          </span>
        </div>
      </header>

      {children}

      {placeholder ?? (
        <div className={`grid gap-2 sm:gap-3 ${activeSlot != null || wide ? "grid-cols-4" : "grid-cols-2"}`}>
          {slots.map((s, i) => (
            <PhotoSlot
              key={i}
              index={i}
              url={s.url}
              status={s.status}
              active={activeSlot === i}
              onSelect={onSelectSlot ? () => onSelectSlot(i) : undefined}
              onRetry={onRetrySlot ? () => onRetrySlot(i) : undefined}
              label={`${name}'s photo ${i + 1}`}
              tilt={complete ? (i % 2 ? 1.2 : -1.2) : 0}
            />
          ))}
        </div>
      )}
    </section>
  );
}
