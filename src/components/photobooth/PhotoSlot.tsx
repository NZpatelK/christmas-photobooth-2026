"use client";

import { motion } from "framer-motion";
import { AlertCircle, Check, Loader2, RotateCcw, Snowflake } from "lucide-react";

export type SlotStatus = "empty" | "uploading" | "done" | "error";

interface Props {
  index: number;
  url: string | null;
  status: SlotStatus;
  active?: boolean;
  onRetry?: () => void;
  onSelect?: () => void;
  label?: string;
  tilt?: number;
}

export function PhotoSlot({ index, url, status, active, onRetry, onSelect, label, tilt = 0 }: Props) {
  const Wrapper = onSelect ? motion.button : motion.div;
  return (
    <Wrapper
      type={onSelect ? "button" : undefined}
      onClick={onSelect}
      layout
      initial={false}
      animate={{ rotate: tilt }}
      whileHover={onSelect ? { y: -3, rotate: 0 } : undefined}
      className={`group relative block w-full overflow-hidden rounded-xl bg-white p-1.5 text-left shadow-card transition ${
        active ? "ring-2 ring-cranberry-500 ring-offset-2 ring-offset-ivory" : ""
      } ${onSelect ? "cursor-pointer" : ""}`}
      aria-label={label ?? `Photo ${index + 1}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gradient-to-br from-cream to-parchment">
        {url ? (
          <motion.img
            key={url}
            src={url}
            alt={label ?? `Photo ${index + 1}`}
            initial={{ opacity: 0, scale: 1.08, filter: "brightness(2)" }}
            animate={{ opacity: 1, scale: 1, filter: "brightness(1)" }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-pine-800/25">
            <Snowflake className="h-7 w-7" />
          </div>
        )}
        <span className="absolute top-1.5 left-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/40 text-[11px] font-semibold text-white backdrop-blur">
          {index + 1}
        </span>
        {status === "uploading" && (
          <div className="absolute inset-0 grid place-items-center bg-black/30 text-white">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}
        {status === "done" && url && (
          <span className="absolute right-1.5 bottom-1.5 grid h-6 w-6 place-items-center rounded-full bg-pine-700 text-white shadow">
            <Check className="h-3.5 w-3.5" />
          </span>
        )}
        {status === "error" && (
          <div className="absolute inset-0 grid place-items-center bg-cranberry-700/70 p-2 text-center text-xs text-white">
            <div className="flex flex-col items-center gap-1">
              <AlertCircle className="h-5 w-5" />
              Didn&rsquo;t upload
              {onRetry && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRetry();
                  }}
                  onKeyDown={(e) => e.key === "Enter" && onRetry()}
                  className="mt-1 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-medium text-cranberry-700"
                >
                  <RotateCcw className="h-3 w-3" /> Retry
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </Wrapper>
  );
}
