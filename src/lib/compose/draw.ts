/* Canvas drawing primitives for the photo-strip compositor. */

export type Ctx = CanvasRenderingContext2D;

export function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Draws an image covering the rect (center crop). */
export function drawCover(ctx: Ctx, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const iw = img.width;
  const ih = img.height;
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}

export function snowflake(ctx: Ctx, x: number, y: number, r: number, color: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r / 7);
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.25, -r * 0.8);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.25, -r * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

export function star(ctx: Ctx, x: number, y: number, r: number, color: string, points = 5, inner = 0.45) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * inner;
    const a = (Math.PI * i) / points - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  star(ctx, x, y, r, color, 4, 0.22);
}

export function heart(ctx: Ctx, x: number, y: number, size: number, color: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size / 32, size / 32);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-18, -2, -14, -18, 0, -9);
  ctx.bezierCurveTo(14, -18, 18, -2, 0, 10);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function ornament(ctx: Ctx, x: number, y: number, r: number, color: string, capColor = "#c9a24a", string = 0) {
  ctx.save();
  if (string > 0) {
    ctx.strokeStyle = capColor;
    ctx.lineWidth = Math.max(1, r / 14);
    ctx.beginPath();
    ctx.moveTo(x, y - r - string);
    ctx.lineTo(x, y - r);
    ctx.stroke();
  }
  // cap
  ctx.fillStyle = capColor;
  roundRect(ctx, x - r * 0.28, y - r * 1.12, r * 0.56, r * 0.3, r * 0.06);
  ctx.fill();
  // ball
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, lighten(color, 0.45));
  g.addColorStop(0.6, color);
  g.addColorStop(1, darken(color, 0.35));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // band
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = r * 0.1;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.98, r * 0.28, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function holly(ctx: Ctx, x: number, y: number, s: number, rot = 0, leaf = "#1f6b4a", berry = "#c42a45") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.rotate(dir * 0.55);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const L = s;
    ctx.quadraticCurveTo(dir * L * 0.25, -L * 0.15, dir * L * 0.18, -L * 0.35);
    ctx.quadraticCurveTo(dir * L * 0.42, -L * 0.4, dir * L * 0.32, -L * 0.6);
    ctx.quadraticCurveTo(dir * L * 0.5, -L * 0.7, dir * L * 0.3, -L);
    ctx.quadraticCurveTo(dir * L * 0.05, -L * 0.7, -dir * L * 0.08, -L * 0.62);
    ctx.quadraticCurveTo(-dir * L * 0.02, -L * 0.4, -dir * L * 0.12, -L * 0.3);
    ctx.quadraticCurveTo(0, -L * 0.1, 0, 0);
    ctx.fillStyle = leaf;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = Math.max(1, s / 40);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * L * 0.1, -L * 0.5, dir * L * 0.28, -L * 0.95);
    ctx.stroke();
    ctx.restore();
  }
  for (const [bx, by] of [
    [-s * 0.1, -s * 0.02],
    [s * 0.1, -s * 0.04],
    [0, s * 0.12],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, s * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = berry;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - s * 0.03, by - s * 0.03, s * 0.03, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fill();
  }
  ctx.restore();
}

export function gift(ctx: Ctx, x: number, y: number, w: number, h: number, box: string, ribbon: string) {
  ctx.save();
  ctx.fillStyle = box;
  roundRect(ctx, x, y, w, h, w * 0.06);
  ctx.fill();
  ctx.fillStyle = darken(box, 0.15);
  ctx.fillRect(x, y, w, h * 0.22);
  ctx.fillStyle = ribbon;
  ctx.fillRect(x + w * 0.42, y, w * 0.16, h);
  ctx.fillRect(x, y + h * 0.08, w, h * 0.1);
  // bow
  ctx.beginPath();
  ctx.ellipse(x + w * 0.38, y - h * 0.08, w * 0.16, h * 0.1, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.62, y - h * 0.08, w * 0.16, h * 0.1, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function bow(ctx: Ctx, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = darken(color, 0.25);
  ctx.lineWidth = s * 0.04;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + dir * s * 0.9, y - s * 0.6, x + dir * s * 1.05, y + s * 0.45, x, y);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * s * 0.45, y + s * 0.95);
    ctx.lineTo(x + dir * s * 0.25, y + s * 0.85);
    ctx.lineTo(x + dir * s * 0.12, y + s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, s * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function pine(ctx: Ctx, x: number, baseY: number, w: number, h: number, color: string, snow?: string) {
  ctx.save();
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const tw = w * (1 - i * 0.24);
    const ty = baseY - h * 0.18 - i * h * 0.26;
    const th = h * 0.42;
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x, ty - th);
    ctx.lineTo(x + tw / 2, ty);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (snow) {
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.22, ty - th * 0.55);
      ctx.lineTo(x, ty - th);
      ctx.lineTo(x + tw * 0.22, ty - th * 0.55);
      ctx.quadraticCurveTo(x, ty - th * 0.42, x - tw * 0.22, ty - th * 0.55);
      ctx.fillStyle = snow;
      ctx.fill();
    }
  }
  ctx.fillStyle = darken(color, 0.3);
  ctx.fillRect(x - w * 0.06, baseY - h * 0.18, w * 0.12, h * 0.18);
  ctx.restore();
}

export function garland(ctx: Ctx, x0: number, x1: number, y: number, sag: number, count: number, scale: number, colors: string[]) {
  ctx.save();
  ctx.strokeStyle = "#1b3a2d";
  ctx.lineWidth = 1.5 * scale;
  const pts: [number, number][] = [];
  const swoops = Math.max(2, Math.round((x1 - x0) / (180 * scale)));
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const px = x0 + (x1 - x0) * t;
    const py = y + Math.abs(Math.sin(t * Math.PI * swoops)) * sag;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const px = x0 + (x1 - x0) * t;
    const py = y + Math.abs(Math.sin(t * Math.PI * swoops)) * sag;
    pts.push([px, py]);
  }
  pts.forEach(([px, py], i) => {
    const c = colors[i % colors.length];
    const glow = ctx.createRadialGradient(px, py + 7 * scale, 0, px, py + 7 * scale, 16 * scale);
    glow.addColorStop(0, c + "aa");
    glow.addColorStop(1, c + "00");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py + 7 * scale, 16 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3b4a40";
    ctx.fillRect(px - 2.5 * scale, py - 1 * scale, 5 * scale, 4 * scale);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(px, py + 8 * scale, 4.5 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.arc(px - 1.5 * scale, py + 6 * scale, 1.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

export function candyStripeFrame(ctx: Ctx, w: number, h: number, inset: number, thick: number, a: string, b: string, stripe: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(inset, inset, w - inset * 2, h - inset * 2);
  ctx.rect(inset + thick, inset + thick, w - (inset + thick) * 2, h - (inset + thick) * 2);
  ctx.clip("evenodd");
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = b;
  ctx.lineWidth = stripe;
  for (let d = -h; d < w + h; d += stripe * 2.2) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + h, h);
    ctx.stroke();
  }
  ctx.restore();
}

export function paperNoise(ctx: Ctx, w: number, h: number, seed: number, alpha = 0.05) {
  const rnd = seeded(seed);
  ctx.save();
  const n = Math.floor((w * h) / 90);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = rnd() > 0.5 ? `rgba(90,60,30,${alpha * rnd()})` : `rgba(255,255,255,${alpha * rnd()})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  // vignette
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(90,55,20,0.18)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/* ---------- color helpers ---------- */
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");

export function lighten(hex: string, amt: number) {
  const [r, g, b] = hexToRgb(hex);
  return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
}
export function darken(hex: string, amt: number) {
  const [r, g, b] = hexToRgb(hex);
  return toHex(r * (1 - amt), g * (1 - amt), b * (1 - amt));
}
export function isDark(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}
