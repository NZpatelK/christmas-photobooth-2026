import type { TemplateId } from "@/types/booth";
import {
  bow,
  candyStripeFrame,
  darken,
  gift,
  heart,
  holly,
  lighten,
  paperNoise,
  pine,
  roundRect,
  seeded,
  snowflake,
  sparkle,
  type Ctx,
} from "./draw";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StripLayout {
  W: number;
  H: number;
  /** unit scale: 1 at preview base size */
  s: number;
  margin: number;
  photos: (Rect & { owner: "host" | "guest"; index: number })[];
  header: Rect;
  footer: Rect;
  seed: number;
}

export type FontRole = "display" | "script" | "hand" | "sans";

export interface TemplateDef {
  id: TemplateId;
  name: string;
  tagline: string;
  defaultBg: string;
  swatches: string[];
  textLight: string; // text colour used on light backgrounds
  textDark: string; // text colour used on dark backgrounds
  accent: string;
  mat: string;
  matPad: number;
  radius: number;
  title: string;
  titleFont: FontRole;
  photoFilter?: string;
  bulbColors: string[];
  ornamentColors: string[];
  ornamentKind: "bauble" | "heart" | "gift";
  snowColor: (bgIsDark: boolean) => string;
  background: (ctx: Ctx, L: StripLayout, bg: string) => void;
  frame: (ctx: Ctx, L: StripLayout, bg: string) => void;
  signature?: (ctx: Ctx, L: StripLayout, bg: string) => void;
}

const fillBg = (ctx: Ctx, L: StripLayout, bg: string) => {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, L.W, L.H);
};

const softGradient = (ctx: Ctx, L: StripLayout, bg: string, top = 0.08, bottom = 0.12) => {
  const g = ctx.createLinearGradient(0, 0, 0, L.H);
  g.addColorStop(0, lighten(bg, top));
  g.addColorStop(1, darken(bg, bottom));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, L.W, L.H);
};

const doubleBorder = (ctx: Ctx, L: StripLayout, color: string, inset: number, gap: number, width: number) => {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width * L.s;
  const i1 = inset * L.s;
  const i2 = (inset + gap) * L.s;
  ctx.strokeRect(i1, i1, L.W - i1 * 2, L.H - i1 * 2);
  ctx.lineWidth = (width / 2) * L.s;
  ctx.strokeRect(i2, i2, L.W - i2 * 2, L.H - i2 * 2);
  ctx.restore();
};

export const TEMPLATES: Record<TemplateId, TemplateDef> = {
  classic: {
    id: "classic",
    name: "Classic Christmas",
    tagline: "Cranberry, pine & gold",
    defaultBg: "#a51d38",
    swatches: ["#a51d38", "#0f3d2e", "#7a1426", "#fbf6ec"],
    textLight: "#0f3d2e",
    textDark: "#fbf1d6",
    accent: "#e8cf86",
    mat: "#fbf6ec",
    matPad: 7,
    radius: 6,
    title: "Merry Christmas",
    titleFont: "script",
    bulbColors: ["#e8cf86", "#7fc8a9", "#f4a259", "#fbf6ec"],
    ornamentColors: ["#e8cf86", "#22684f", "#fbf6ec"],
    ornamentKind: "bauble",
    snowColor: (d) => (d ? "rgba(255,255,255,0.55)" : "rgba(15,61,46,0.25)"),
    background: (ctx, L, bg) => softGradient(ctx, L, bg, 0.06, 0.18),
    frame: (ctx, L) => doubleBorder(ctx, L, "#c9a24a", 14, 8, 3),
    signature: (ctx, L) => {
      const s = L.s;
      holly(ctx, 34 * s, 40 * s, 46 * s, -0.6);
      holly(ctx, L.W - 34 * s, 40 * s, 46 * s, 0.6);
      holly(ctx, 34 * s, L.H - 34 * s, 40 * s, Math.PI + 0.6);
      holly(ctx, L.W - 34 * s, L.H - 34 * s, 40 * s, Math.PI - 0.6);
    },
  },

  workshop: {
    id: "workshop",
    name: "Santa's Workshop",
    tagline: "Gifts, ribbons & candy canes",
    defaultBg: "#c42a45",
    swatches: ["#c42a45", "#8c1730", "#17523e", "#f3ead7"],
    textLight: "#8c1730",
    textDark: "#fff6e3",
    accent: "#fbf6ec",
    mat: "#fffaf0",
    matPad: 8,
    radius: 14,
    title: "Ho Ho Ho!",
    titleFont: "display",
    bulbColors: ["#fbf6ec", "#e8cf86", "#7fc8a9"],
    ornamentColors: ["#17523e", "#e8cf86", "#fbf6ec", "#1e4f8a"],
    ornamentKind: "gift",
    snowColor: (d) => (d ? "rgba(255,255,255,0.6)" : "rgba(140,23,48,0.22)"),
    background: (ctx, L, bg) => {
      fillBg(ctx, L, bg);
      // soft polka dots like wrapping paper
      const s = L.s;
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      for (let y = 0; y < L.H; y += 34 * s) {
        for (let x = ((y / (34 * s)) % 2) * 17 * s; x < L.W; x += 34 * s) {
          ctx.beginPath();
          ctx.arc(x, y, 4 * s, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    frame: (ctx, L) => candyStripeFrame(ctx, L.W, L.H, 0, 14 * L.s, "#fbf6ec", "#c42a45", 7 * L.s),
    signature: (ctx, L) => {
      const s = L.s;
      bow(ctx, L.W / 2, 22 * s, 30 * s, "#e8cf86");
      // stack of gifts in the bottom corners
      gift(ctx, 22 * s, L.H - 66 * s, 44 * s, 40 * s, "#17523e", "#e8cf86");
      gift(ctx, 64 * s, L.H - 52 * s, 32 * s, 28 * s, "#e8cf86", "#c42a45");
      gift(ctx, L.W - 66 * s, L.H - 66 * s, 44 * s, 40 * s, "#fbf6ec", "#c42a45");
      gift(ctx, L.W - 96 * s, L.H - 52 * s, 32 * s, 28 * s, "#1e4f8a", "#fbf6ec");
    },
  },

  wonderland: {
    id: "wonderland",
    name: "Winter Wonderland",
    tagline: "Icy blues & snowy pines",
    defaultBg: "#dceaf5",
    swatches: ["#dceaf5", "#f4f8fb", "#1c3557", "#b9d3e8"],
    textLight: "#1c3557",
    textDark: "#eef5fb",
    accent: "#8fb4d6",
    mat: "#ffffff",
    matPad: 6,
    radius: 10,
    title: "Let it Snow",
    titleFont: "script",
    bulbColors: ["#ffffff", "#bfe3ff", "#e8f4ff"],
    ornamentColors: ["#8fb4d6", "#ffffff", "#c9d8e6"],
    ornamentKind: "bauble",
    snowColor: (d) => (d ? "rgba(255,255,255,0.75)" : "rgba(28,53,87,0.28)"),
    background: (ctx, L, bg) => {
      const g = ctx.createLinearGradient(0, 0, 0, L.H);
      g.addColorStop(0, lighten(bg, 0.5));
      g.addColorStop(0.55, bg);
      g.addColorStop(1, darken(bg, 0.08));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, L.W, L.H);
    },
    frame: (ctx, L, bg) => {
      ctx.save();
      ctx.strokeStyle = darken(bg, 0.25) + "88";
      ctx.lineWidth = 1.5 * L.s;
      roundRect(ctx, 14 * L.s, 14 * L.s, L.W - 28 * L.s, L.H - 28 * L.s, 22 * L.s);
      ctx.stroke();
      ctx.restore();
    },
    signature: (ctx, L, bg) => {
      const s = L.s;
      const rnd = seeded(L.seed + 7);
      // snowy hills + pine forest along the bottom
      const hillY = L.H - 46 * s;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(0, L.H);
      ctx.lineTo(0, hillY);
      for (let x = 0; x <= L.W; x += 20 * s) ctx.lineTo(x, hillY + Math.sin(x / (70 * s)) * 8 * s);
      ctx.lineTo(L.W, L.H);
      ctx.fill();
      const tree = darken(bg, 0.55);
      const n = Math.max(4, Math.round(L.W / (60 * s)));
      for (let i = 0; i < n; i++) {
        const x = (i + 0.3 + rnd() * 0.4) * (L.W / n);
        if (Math.abs(x - L.W / 2) < L.W * 0.18) continue; // leave room for text
        const h = (34 + rnd() * 30) * s;
        pine(ctx, x, hillY + 8 * s, h * 0.7, h, tree, "#ffffff");
      }
    },
  },

  romance: {
    id: "romance",
    name: "Christmas Romance",
    tagline: "Blush, hearts & fairy lights",
    defaultBg: "#f6d6d9",
    swatches: ["#f6d6d9", "#fbeaea", "#7a1f3a", "#e9a6b2"],
    textLight: "#8c1730",
    textDark: "#fde8ec",
    accent: "#d4566f",
    mat: "#fffafa",
    matPad: 7,
    radius: 16,
    title: "Our Christmas",
    titleFont: "script",
    bulbColors: ["#fff1c9", "#ffd1dc", "#ffe7a3"],
    ornamentColors: ["#d4566f", "#e98a9b", "#c9a24a"],
    ornamentKind: "heart",
    snowColor: (d) => (d ? "rgba(255,255,255,0.6)" : "rgba(212,86,111,0.28)"),
    background: (ctx, L, bg) => {
      const g = ctx.createRadialGradient(L.W / 2, L.H * 0.3, 0, L.W / 2, L.H * 0.4, Math.max(L.W, L.H) * 0.8);
      g.addColorStop(0, lighten(bg, 0.35));
      g.addColorStop(1, darken(bg, 0.06));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, L.W, L.H);
    },
    frame: (ctx, L) => {
      ctx.save();
      ctx.setLineDash([2 * L.s, 7 * L.s]);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#d4566f";
      ctx.lineWidth = 2.5 * L.s;
      roundRect(ctx, 16 * L.s, 16 * L.s, L.W - 32 * L.s, L.H - 32 * L.s, 26 * L.s);
      ctx.stroke();
      ctx.restore();
    },
    signature: (ctx, L) => {
      const s = L.s;
      const rnd = seeded(L.seed + 3);
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0;
        const x = side ? (10 + rnd() * 18) * s : L.W - (10 + rnd() * 18) * s;
        const y = (80 + rnd() * (L.H / s - 160)) * s;
        heart(ctx, x, y, (10 + rnd() * 10) * s, i % 3 ? "#d4566f" : "#c9a24a", (rnd() - 0.5) * 0.8);
      }
    },
  },

  vintage: {
    id: "vintage",
    name: "Vintage Christmas",
    tagline: "Old postcards & retro stripes",
    defaultBg: "#efe2c4",
    swatches: ["#efe2c4", "#e6d3ad", "#2f4a3a", "#7c2b25"],
    textLight: "#7c2b25",
    textDark: "#f3e6c8",
    accent: "#2f4a3a",
    mat: "#f8f0dc",
    matPad: 9,
    radius: 2,
    title: "Season's Greetings",
    titleFont: "display",
    photoFilter: "sepia(0.28) saturate(0.88) contrast(1.04)",
    bulbColors: ["#e7b448", "#b2412e", "#4f7a5c"],
    ornamentColors: ["#b2412e", "#4f7a5c", "#c99a3a"],
    ornamentKind: "bauble",
    snowColor: (d) => (d ? "rgba(255,248,230,0.6)" : "rgba(124,43,37,0.22)"),
    background: (ctx, L, bg) => {
      fillBg(ctx, L, bg);
      paperNoise(ctx, L.W, L.H, L.seed, 0.12);
    },
    frame: (ctx, L) => {
      const s = L.s;
      // retro triple stripe border
      const stripes: [string, number][] = [
        ["#7c2b25", 8],
        ["#f3e6c8", 4],
        ["#2f4a3a", 4],
      ];
      let inset = 10;
      ctx.save();
      for (const [c, w] of stripes) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w * s;
        ctx.strokeRect((inset + w / 2) * s, (inset + w / 2) * s, L.W - (inset * 2 + w) * s, L.H - (inset * 2 + w) * s);
        inset += w;
      }
      ctx.restore();
    },
    signature: (ctx, L) => {
      const s = L.s;
      // corner stars like an old greeting card
      for (const [x, y] of [
        [40, 44],
        [L.W / s - 40, 44],
      ])
        sparkle(ctx, x * s, y * s, 12 * s, "#c99a3a");
    },
  },

  minimal: {
    id: "minimal",
    name: "Minimal Christmas",
    tagline: "Ivory, quiet & elegant",
    defaultBg: "#fbf8f1",
    swatches: ["#fbf8f1", "#f1ece1", "#e8efe9", "#1d2b25"],
    textLight: "#1d2b25",
    textDark: "#f5f1e8",
    accent: "#1f6b4a",
    mat: "#ffffff",
    matPad: 0,
    radius: 3,
    title: "Merry & Bright",
    titleFont: "display",
    bulbColors: ["#c9a24a", "#e8cf86"],
    ornamentColors: ["#1f6b4a", "#c42a45", "#c9a24a"],
    ornamentKind: "bauble",
    snowColor: (d) => (d ? "rgba(255,255,255,0.5)" : "rgba(29,43,37,0.14)"),
    background: (ctx, L, bg) => fillBg(ctx, L, bg),
    frame: (ctx, L, bg) => {
      ctx.save();
      ctx.strokeStyle = darken(bg, 0.3) + "66";
      ctx.lineWidth = 1 * L.s;
      ctx.strokeRect(12 * L.s, 12 * L.s, L.W - 24 * L.s, L.H - 24 * L.s);
      ctx.restore();
    },
    signature: (ctx, L) => {
      const s = L.s;
      // a single tiny sprig above the title
      holly(ctx, L.W / 2, L.footer.y + 18 * s, 22 * s, 0, "#1f6b4a", "#c42a45");
    },
  },
};

export const TEMPLATE_LIST = Object.values(TEMPLATES);

export { snowflake };
