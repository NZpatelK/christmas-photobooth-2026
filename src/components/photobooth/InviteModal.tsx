"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { InvitePanel } from "./InvitePanel";

interface Props {
  open: boolean;
  onClose: () => void;
  sessionId: string;
  hostName: string;
  title: string;
  live?: boolean;
}

/** The invitation, front and centre — shown first so the link is never missed. */
export function InviteModal({ open, onClose, sessionId, hostName, title, live }: Props) {
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    continueRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="invite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-pine-950/85 p-4 backdrop-blur-md sm:p-6"
          onClick={onClose}
        >
          <div className="flex min-h-full items-center justify-center">
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Invite your Christmas partner"
              className="relative w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ivory/90">
                  <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-gold-300 text-xs font-bold text-pine-950">
                    1
                  </span>
                  Send the link{live ? " — they’ll appear on your screen live" : ""}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close invitation"
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ivory pr-4 pl-3 text-sm font-medium text-pine-900 shadow-lg transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 active:scale-95"
                >
                  <X className="h-4 w-4" strokeWidth={2.5} />
                  Close
                </button>
              </div>
              <InvitePanel sessionId={sessionId} hostName={hostName} title={title} live={live} />
              <div className="mt-4 flex flex-col items-center gap-2">
                <Button ref={continueRef} size="lg" variant="gold" onClick={onClose} className="min-w-64">
                  I&rsquo;ve sent it — open my camera <ArrowRight className="h-5 w-5" />
                </Button>
                <p className="text-xs text-ivory/70">You can find this link again any time with the Invite button.</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
