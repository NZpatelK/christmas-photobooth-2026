"use client";

import { useEffect, useState } from "react";
import { loadStripImage, type StripImage } from "@/lib/compose/render";
import { PHOTOS_PER_PERSON, type ParticipantView } from "@/types/booth";

/** Loads a participant's photos as canvas-safe bitmaps; reloads only when a photo actually changes. */
export function useStripImages(p: ParticipantView | null | undefined) {
  const [images, setImages] = useState<(StripImage | null)[]>(() => Array(PHOTOS_PER_PERSON).fill(null));
  const [failed, setFailed] = useState(false);
  const [loadedSig, setLoadedSig] = useState<string | null>(null);
  const signature = p?.photos.map((x) => x?.key ?? "").join("|") ?? "";

  useEffect(() => {
    if (!p) return;
    let alive = true;
    Promise.all(p.photos.map((ph) => (ph ? loadStripImage(ph.url).catch(() => null) : Promise.resolve(null)))).then(
      (imgs) => {
        if (!alive) return;
        setImages(imgs);
        setFailed(imgs.some((x, i) => !x && p.photos[i]));
        setLoadedSig(signature);
      },
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  /** true until the current set of photos has finished loading */
  const loading = Boolean(p) && loadedSig !== signature;
  return { images, failed, loading };
}
