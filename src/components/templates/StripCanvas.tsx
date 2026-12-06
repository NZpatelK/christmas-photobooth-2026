"use client";

import { useEffect, useRef, useState } from "react";
import { ensureFontsLoaded, renderStrip, resolveFonts, type StripImage } from "@/lib/compose/render";
import type { StripDesign } from "@/types/booth";

interface Props {
  design: StripDesign;
  hostPhotos: (StripImage | null)[];
  guestPhotos: (StripImage | null)[];
  /** render scale; the canvas is then CSS-scaled to fit its container */
  scale?: number;
  className?: string;
  onRendered?: (canvas: HTMLCanvasElement) => void;
}

/** Live preview: renders the real compositor output into a canvas. */
export function StripCanvas({ design, hostPhotos, guestPhotos, scale = 1, className = "", onRendered }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void ensureFontsLoaded(resolveFonts()).then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderStrip(canvas, { design, hostPhotos, guestPhotos, fonts: resolveFonts() }, scale * dpr);
    onRendered?.(canvas);
  }, [design, hostPhotos, guestPhotos, scale, fontsReady, onRendered]);

  return <canvas ref={ref} className={`block h-auto w-full ${className}`} aria-label="Photo strip preview" role="img" />;
}
