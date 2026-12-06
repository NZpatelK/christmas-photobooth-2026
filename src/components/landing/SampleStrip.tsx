"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { StripCanvas } from "@/components/templates/StripCanvas";
import { defaultDesign } from "@/lib/design";
import { samplePhotos } from "@/lib/compose/samples";
import type { StripDesign, TemplateId } from "@/types/booth";

type Photos = ReturnType<typeof samplePhotos>;

export function SampleStrip() {
  const [photos, setPhotos] = useState<Photos | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPhotos(samplePhotos()), []);
  const [design] = useState<StripDesign>(() => ({
    ...defaultDesign("Maya", "Leo", "24 December 2026"),
    message: "Same moon, same snow, same us",
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, rotate: 0 }}
      animate={{ opacity: 1, y: 0, rotate: 3 }}
      transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1], delay: 0.3 }}
      className="relative mx-auto w-[260px] sm:w-[300px]"
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="overflow-hidden rounded-md shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10"
      >
        {photos ? (
          <StripCanvas design={design} hostPhotos={photos.host} guestPhotos={photos.guest} scale={0.6} />
        ) : (
          <div className="aspect-[640/1240] w-full animate-pulse bg-cranberry-600/60" />
        )}
      </motion.div>
      {/* tape */}
      <div className="absolute -top-3 left-1/2 h-7 w-24 -translate-x-1/2 -rotate-3 bg-ivory/70 shadow-sm backdrop-blur-sm" />
    </motion.div>
  );
}

export function TemplateThumb({ template }: { template: TemplateId }) {
  const [photos, setPhotos] = useState<Photos | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setPhotos(samplePhotos()), []);
  const [design] = useState<StripDesign>(() => ({ ...defaultDesign("Ava", "Sam", "25 December 2026"), template, message: "" }));
  if (!photos) return <div className="aspect-[640/1240] w-full animate-pulse rounded bg-cream" />;
  return <StripCanvas design={design} hostPhotos={photos.host} guestPhotos={photos.guest} scale={0.35} />;
}
