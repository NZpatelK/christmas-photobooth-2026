import type { Arrangement, StripDesign } from "@/types/booth";
import { TEMPLATES, type FontRole, type StripLayout, type TemplateDef } from "./templates";
import { drawCover, garland, gift, heart, isDark, ornament, roundRect, seeded, snowflake, sparkle, star, type Ctx } from "./draw";

/*
 * Pure canvas compositor. Renders the final photo strip independently of the
 * page — the same function drives the live preview (small scale) and the
 * high-resolution download (large scale).
 */

export type StripImage = CanvasImageSource & { width: number; height: number };

export interface StripInput {
  design: StripDesign;
  hostPhotos: (StripImage | null)[];
  guestPhotos: (StripImage | null)[];
  /** Fonts resolved from CSS variables (see resolveFonts). */
  fonts: Record<FontRole, string>;
}

/** Export scale: 640px base width × 3 = 1920px wide print. */
export const EXPORT_SCALE = 3;

/**
 * "side-by-side": each row is one joined frame — Person A's photo on the
 * left, Person B's on the right, touching at a seam in the middle so gestures
 * like a two-handed heart line up across the two photos.
 *
 * "single": a same-room shoot — one full-width photo of everyone per row.
 */
export function computeLayout(s: number, seed = 7, arrangement: Arrangement = "side-by-side"): StripLayout {
  const m = 44;
  const W = 640;
  const photos: StripLayout["photos"] = [];
  const single = arrangement === "single";
  const pw = single ? W - m * 2 : (W - m * 2) / 2;
  const ph = pw * 0.75;
  const gap = 18;
  const top = m + 70;
  const header = { x: m, y: m, w: W - m * 2, h: 60 };
  for (let i = 0; i < 4; i++) {
    const y = top + i * (ph + gap);
    photos.push({ x: m, y, w: pw, h: ph, owner: "host", index: i });
    if (!single) photos.push({ x: m + pw, y, w: pw, h: ph, owner: "guest", index: i });
  }
  const fy = top + 4 * ph + 3 * gap + 18;
  const footer = { x: m, y: fy, w: W - m * 2, h: 210 };
  const H = fy + 210 + m;

  const sc = <T extends { x: number; y: number; w: number; h: number }>(r: T): T => ({
    ...r,
    x: r.x * s,
    y: r.y * s,
    w: r.w * s,
    h: r.h * s,
  });
  return {
    W: Math.round(W * s),
    H: Math.round(H * s),
    s,
    margin: m * s,
    photos: photos.map(sc),
    header: sc(header),
    footer: sc(footer),
    seed,
  };
}

/** Reads next/font family names from CSS variables so canvas text matches the site. */
export function resolveFonts(): Record<FontRole, string> {
  const cs = getComputedStyle(document.documentElement);
  const get = (v: string, fb: string) => cs.getPropertyValue(v).trim() || fb;
  return {
    display: get("--font-fraunces", "Georgia, serif"),
    sans: get("--font-dm-sans", "system-ui, sans-serif"),
    script: get("--font-parisienne", "cursive"),
    hand: get("--font-caveat", "cursive"),
  };
}

export async function ensureFontsLoaded(fonts: Record<FontRole, string>) {
  if (!("fonts" in document)) return;
  await Promise.all(
    Object.values(fonts).flatMap((f) => [document.fonts.load(`400 40px ${f}`), document.fonts.load(`600 40px ${f}`)]),
  ).catch(() => {});
}

function fitText(ctx: Ctx, text: string, font: (size: number) => string, start: number, maxW: number, min = 8) {
  let size = start;
  ctx.font = font(size);
  while (size > min && ctx.measureText(text).width > maxW) {
    size -= 1;
    ctx.font = font(size);
  }
  return size;
}

function wrapLines(ctx: Ctx, text: string, maxW: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  return lines;
}

type PhotoRect = StripLayout["photos"][number];

/** Rounded rect with independent corner radii [tl, tr, br, bl]. */
function roundRectCorners(ctx: Ctx, x: number, y: number, w: number, h: number, [tl, tr, br, bl]: number[]) {
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl);
  ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}

/**
 * Draws one row inside a single mat: either A's and B's photos joined at the
 * centre seam (so the two halves read as one picture), or one full-width photo.
 */
function drawPhotoRow(
  ctx: Ctx,
  t: TemplateDef,
  L: StripLayout,
  rects: PhotoRect[],
  imgs: (StripImage | null)[],
  placeholderInk: string,
) {
  const s = L.s;
  const pad = Math.max(t.matPad, 3) * s;
  const left = rects[0];
  const x = left.x;
  const w = rects.reduce((sum, r) => sum + r.w, 0);
  const r = t.radius * s;

  ctx.save();
  ctx.shadowColor = "rgba(30,15,10,0.28)";
  ctx.shadowBlur = 10 * s;
  ctx.shadowOffsetY = 3 * s;
  roundRect(ctx, x - pad, left.y - pad, w + pad * 2, left.h + pad * 2, r + pad / 2);
  ctx.fillStyle = t.matPad ? t.mat : "#ffffff";
  ctx.fill();
  ctx.restore();

  rects.forEach((rect, i) => {
    ctx.save();
    // only the outer corners are rounded — the seam is perfectly straight
    const corners = rects.length === 1 ? [r, r, r, r] : i === 0 ? [r, 0, 0, r] : [0, r, r, 0];
    roundRectCorners(ctx, rect.x, rect.y, rect.w, rect.h, corners);
    ctx.clip();
    const img = imgs[i];
    if (img) {
      if (t.photoFilter) ctx.filter = t.photoFilter;
      drawCover(ctx, img, rect.x, rect.y, rect.w, rect.h);
      ctx.filter = "none";
    } else {
      const g = ctx.createLinearGradient(rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
      g.addColorStop(0, "#eee6d6");
      g.addColorStop(1, "#d9cdb6");
      ctx.fillStyle = g;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      snowflake(ctx, rect.x + rect.w / 2, rect.y + rect.h / 2, Math.min(rect.w, rect.h) * 0.16, placeholderInk);
    }
    ctx.restore();
  });
}

export function renderStrip(canvas: HTMLCanvasElement, input: StripInput, scale: number) {
  const { design, fonts } = input;
  const t = TEMPLATES[design.template];
  const L = computeLayout(scale, 11 + design.template.length * 13, design.arrangement);
  const single = design.arrangement === "single";
  canvas.width = L.W;
  canvas.height = L.H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const s = L.s;
  const bg = design.background ?? t.defaultBg;
  const dark = isDark(bg);
  const ink = dark ? t.textDark : t.textLight;
  const deco = new Set(design.decorations);
  const rnd = seeded(L.seed);

  // 1. background + template signature behind everything
  t.background(ctx, L, bg);

  // 2. scattered decorations (behind photos)
  if (deco.has("snow")) {
    const n = Math.round((L.W * L.H) / (s * s * 5200));
    for (let i = 0; i < n; i++) {
      const x = rnd() * L.W;
      const y = rnd() * L.H;
      if (rnd() > 0.55) snowflake(ctx, x, y, (3 + rnd() * 6) * s, t.snowColor(dark), rnd() * 2);
      else {
        ctx.fillStyle = t.snowColor(dark);
        ctx.beginPath();
        ctx.arc(x, y, (1 + rnd() * 2.2) * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (deco.has("stars")) {
    const n = Math.round((L.W * L.H) / (s * s * 16000));
    for (let i = 0; i < n; i++) {
      const c = i % 3 === 0 ? "#fff6d5" : "#e8cf86";
      sparkle(ctx, rnd() * L.W, rnd() * L.H, (3 + rnd() * 5) * s, c);
    }
  }

  t.frame(ctx, L, bg);
  t.signature?.(ctx, L, bg);

  if (deco.has("lights")) {
    garland(ctx, 10 * s, L.W - 10 * s, 6 * s, 16 * s, Math.max(8, Math.round(L.W / (40 * s))), s, t.bulbColors);
  }

  // 3. photos
  const ink3 = "rgba(15,61,46,0.3)";
  if (single) {
    for (const a of L.photos) drawPhotoRow(ctx, t, L, [a], [input.hostPhotos[a.index] ?? null], ink3);
  } else {
    for (let i = 0; i < L.photos.length; i += 2) {
      const a = L.photos[i];
      const b = L.photos[i + 1];
      drawPhotoRow(ctx, t, L, [a, b], [input.hostPhotos[a.index] ?? null, input.guestPhotos[b.index] ?? null], ink3);
    }
  }

  // 4. names
  const hostName = design.hostLabel || "You";
  const guestName = design.guestLabel || "Me";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  if (single) {
    // one name line for everyone in the room, between two hearts
    const cy = L.header.y + L.header.h / 2 + 6 * s;
    ctx.textAlign = "center";
    const font = (z: number) => `500 ${z}px ${fonts.display}`;
    const label = design.hostLabel || "Us";
    const size = fitText(ctx, label, font, 34 * s, L.header.w - 120 * s);
    ctx.fillText(label, L.W / 2, cy);
    const half = ctx.measureText(label).width / 2 + size * 0.9;
    const hc = t.ornamentKind === "heart" ? t.accent : "#c42a45";
    heart(ctx, L.W / 2 - half, cy, 16 * s, hc);
    heart(ctx, L.W / 2 + half, cy, 16 * s, hc);
  } else {
    const colW = L.photos[0].w;
    const cy = L.header.y + L.header.h / 2 + 6 * s;
    ctx.textAlign = "center";
    const font = (z: number) => `500 ${z}px ${fonts.display}`;
    fitText(ctx, hostName, font, 30 * s, colW - 40 * s);
    ctx.fillText(hostName, L.photos[0].x + colW / 2, cy);
    fitText(ctx, guestName, font, 30 * s, colW - 40 * s);
    ctx.fillText(guestName, L.photos[1].x + colW / 2, cy);
    heart(ctx, L.W / 2, cy, 18 * s, t.ornamentKind === "heart" ? t.accent : "#c42a45");
  }

  // 5. footer: title, message, date
  const f = L.footer;
  const cx = f.x + f.w / 2;
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  const titleFont = (z: number) =>
    t.titleFont === "script" ? `400 ${z}px ${fonts.script}` : `600 ${z}px ${fonts.display}`;
  const titleSize = 56;
  fitText(ctx, t.title, titleFont, titleSize * s, f.w - 40 * s);
  const titleY = f.y + (t.id === "minimal" ? 62 : 48) * s;
  ctx.fillText(t.title, cx, titleY);

  let y = titleY + 50 * s;
  if (design.message.trim()) {
    ctx.font = `500 ${24 * s}px ${fonts.hand}`;
    const lines = wrapLines(ctx, design.message.trim(), f.w - 50 * s, 2);
    for (const line of lines) {
      ctx.fillText(line, cx, y);
      y += 28 * s;
    }
  }
  if (design.date) {
    ctx.font = `600 ${12 * s}px ${fonts.sans}`;
    ctx.globalAlpha = 0.85;
    const label = design.date.toUpperCase().split("").join(String.fromCharCode(8202));
    ctx.fillText(label, cx, Math.min(y + 8 * s, f.y + f.h - 14 * s));
    ctx.globalAlpha = 1;
  }

  // maker's mark in the bottom margin
  ctx.font = `600 ${9 * s}px ${fonts.sans}`;
  ctx.globalAlpha = 0.5;
  ctx.fillText(
    "SANTA PHOTOBOOTH · © KARAN PATEL NZ".split("").join(String.fromCharCode(8202)),
    cx,
    f.y + f.h + (L.H - f.y - f.h) / 2 + 3 * s,
  );
  ctx.globalAlpha = 1;

  // 6. ornaments / hearts / gifts hanging in the margins
  if (deco.has("ornaments")) {
    const spots: [number, number][] = [
      [f.x + 30 * s, f.y + f.h * 0.55],
      [f.x + f.w - 30 * s, f.y + f.h * 0.55],
    ];
    spots.forEach(([x, oy], i) => {
      const c = t.ornamentColors[i % t.ornamentColors.length];
      if (t.ornamentKind === "heart") heart(ctx, x, oy, 30 * s, c, (i - 1) * 0.2);
      else if (t.ornamentKind === "gift") gift(ctx, x - 16 * s, oy - 12 * s, 32 * s, 28 * s, c, "#c42a45");
      else ornament(ctx, x, oy, 13 * s, c, "#c9a24a", 14 * s);
    });
    // star on top (classic/minimal/vintage)
    if (t.ornamentKind === "bauble") star(ctx, cx, f.y + 6 * s, 9 * s, "#e8cf86");
  }

  return L;
}

/** Load an image URL (signed URL or data URL) into a canvas-safe bitmap. */
export async function loadStripImage(url: string): Promise<StripImage> {
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) throw new Error(String(res.status));
    const blob = await res.blob();
    return await createImageBitmap(blob);
  } catch {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg", quality = 0.95) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not export image"))), type, quality),
  );
}
