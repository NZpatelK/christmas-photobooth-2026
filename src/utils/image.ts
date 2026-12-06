"use client";

/** All booth photos are 4:3 landscape, max 1280×960, JPEG. */
export const PHOTO_W = 1280;
export const PHOTO_H = 960;
const ASPECT = PHOTO_W / PHOTO_H;

function cropToCanvas(source: CanvasImageSource, sw: number, sh: number, mirror: boolean, maxW = PHOTO_W) {
  let cw = sw;
  let ch = sw / ASPECT;
  if (ch > sh) {
    ch = sh;
    cw = sh * ASPECT;
  }
  const outW = Math.min(maxW, Math.round(cw));
  const outH = Math.round(outW / ASPECT);
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  if (mirror) {
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, outW, outH);
  return canvas;
}

function toJpeg(canvas: HTMLCanvasElement, quality = 0.88): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("capture failed"))), "image/jpeg", quality),
  );
}

/** Grab the current video frame, centre-cropped to 4:3 (mirrored like the preview for selfies). */
export async function captureFrame(video: HTMLVideoElement, mirror: boolean, maxW = PHOTO_W): Promise<Blob> {
  if (!video.videoWidth) throw new Error("camera not ready");
  return toJpeg(cropToCanvas(video, video.videoWidth, video.videoHeight, mirror, maxW));
}

/** Fallback when there's no camera: normalise an uploaded image to the same format. */
export async function fileToPhoto(file: File, maxW = PHOTO_W): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(async () => {
    // Safari < 17 fallback
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  });
  return toJpeg(cropToCanvas(bitmap, bitmap.width, bitmap.height, false, maxW));
}
