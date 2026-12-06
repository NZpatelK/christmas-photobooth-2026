"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Snowfall } from "./Snowfall";
import { Button } from "@/components/shared/Button";
import { useSound } from "@/components/shared/SoundProvider";

interface Props {
  hostName: string;
  guestName: string;
  hostPhotos: (string | null)[];
  guestPhotos: (string | null)[];
  onContinue: () => void;
  onClose: () => void;
}

/** "Surprise delivery": a gift box bursts open and both halves fly together. */
export function GiftDelivery({ hostName, guestName, hostPhotos, guestPhotos, onContinue, onClose }: Props) {
  const [stage, setStage] = useState<"arrive" | "open" | "together">("arrive");
  const { play } = useSound();

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setStage("open");
      play("bells");
    }, 1700);
    const t2 = window.setTimeout(() => setStage("together"), 2600);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [play]);

  const columns: [string, (string | null)[], number][] = [
    [hostName, hostPhotos, -1],
    [guestName, guestPhotos, 1],
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="night fixed inset-0 z-50 grid place-items-center overflow-y-auto p-6 text-ivory"
      role="dialog"
      aria-modal
      aria-label="Your photos have come together"
    >
      <Snowfall count={36} />
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center text-center">
        <AnimatePresence mode="wait">
          {stage !== "together" ? (
            <motion.div
              key="box"
              initial={{ y: -400, rotate: -10 }}
              animate={stage === "arrive" ? { y: 0, rotate: [0, -6, 6, -4, 4, 0] } : { y: 0, scale: 1.1 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={stage === "arrive" ? { y: { type: "spring", stiffness: 90, damping: 12 }, rotate: { delay: 0.9, duration: 0.7 } } : { duration: 0.3 }}
              className="relative mt-24 h-48 w-48"
            >
              {/* lid */}
              <motion.div
                animate={stage === "open" ? { y: -140, rotate: -25, opacity: 0 } : { y: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="absolute -top-6 -left-3 z-10 h-12 w-54 rounded-lg bg-cranberry-500 shadow-lg"
                style={{ width: "13.5rem" }}
              >
                <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-gold-300" />
                <div className="absolute -top-9 left-1/2 flex -translate-x-1/2 gap-0">
                  <span className="block h-10 w-12 -rotate-[25deg] rounded-full border-[6px] border-gold-300" />
                  <span className="block h-10 w-12 rotate-[25deg] rounded-full border-[6px] border-gold-300" />
                </div>
              </motion.div>
              {/* box */}
              <div className="absolute inset-0 rounded-lg bg-cranberry-600 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]">
                <div className="absolute inset-y-0 left-1/2 w-8 -translate-x-1/2 bg-gold-300" />
              </div>
              {stage === "open" && (
                <motion.div
                  initial={{ scale: 0, opacity: 1 }}
                  animate={{ scale: 3, opacity: 0 }}
                  transition={{ duration: 0.9 }}
                  className="absolute inset-0 -z-10 rounded-full bg-gold-300 blur-2xl"
                />
              )}
              <p className="absolute -bottom-14 inset-x-0 text-sm text-ivory/70">A special delivery from the North Pole…</p>
            </motion.div>
          ) : (
            <motion.div key="together" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
              <motion.p initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-script text-3xl text-gold-300">
                special delivery
              </motion.p>
              <motion.h2
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="font-display text-3xl leading-tight sm:text-4xl"
              >
                Your photos have finally come together!
              </motion.h2>
              <div className="mx-auto mt-6 grid max-w-[min(18rem,32vh)] grid-cols-2 gap-2.5">
                {columns.map(([name, photos, dir]) => (
                  <div key={dir}>
                    <p className="mb-2 truncate font-display text-gold-300">{name}</p>
                    <div className="space-y-1.5">
                      {photos.map((u, i) => (
                        <motion.div
                          key={i}
                          initial={{ x: dir * 260, y: 120, rotate: dir * 25, opacity: 0 }}
                          animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                          transition={{ type: "spring", stiffness: 110, damping: 15, delay: 0.25 + i * 0.12 }}
                          className="aspect-[4/3] overflow-hidden rounded-md bg-ivory p-1 shadow-lg"
                        >
                          {u && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={u} alt="" className="h-full w-full rounded-sm object-cover" />
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.1 }}
                className="mt-6 flex flex-col items-center gap-3"
              >
                <Button variant="gold" size="lg" onClick={onContinue}>
                  <Sparkles className="h-5 w-5" /> Design our Christmas photo strip
                </Button>
                <button type="button" onClick={onClose} className="text-sm text-ivory/60 underline-offset-4 hover:underline">
                  Stay on the booth
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
