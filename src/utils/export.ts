"use client";

import { canvasToBlob, EXPORT_SCALE, renderStrip, resolveFonts, ensureFontsLoaded, type StripImage } from "@/lib/compose/render";
import type { StripDesign } from "@/types/booth";

export interface ExportedStrip {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

/** Renders the strip off-screen at print resolution — independent of the page UI. */
export async function exportStrip(
  design: StripDesign,
  hostPhotos: (StripImage | null)[],
  guestPhotos: (StripImage | null)[],
  type: "image/png" | "image/jpeg" = "image/png",
): Promise<ExportedStrip> {
  const fonts = resolveFonts();
  await ensureFontsLoaded(fonts);
  const canvas = document.createElement("canvas");
  renderStrip(canvas, { design, hostPhotos, guestPhotos, fonts }, EXPORT_SCALE);
  const blob = await canvasToBlob(canvas, type, 0.94);
  return { blob, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height };
}

export function stripFileName(design: StripDesign, ext: "png" | "jpg") {
  const names = [design.hostLabel, design.guestLabel].filter(Boolean).join("-") || "our";
  return `${names}-christmas-photobooth.${ext}`.toLowerCase().replace(/[^a-z0-9.-]+/g, "-");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Shares the image file where supported; otherwise shares/copies a link. Returns what happened. */
export async function shareStrip(blob: Blob, filename: string, link: string): Promise<"shared" | "copied" | "cancelled"> {
  const file = new File([blob], filename, { type: blob.type });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Our Christmas photo strip", text: "Made in Santa Photobooth 🎄" });
      return "shared";
    }
    if (navigator.share) {
      await navigator.share({ title: "Our Christmas photo strip", url: link });
      return "shared";
    }
  } catch (e) {
    if ((e as DOMException)?.name === "AbortError") return "cancelled";
  }
  await navigator.clipboard?.writeText(link).catch(() => {});
  return "copied";
}
