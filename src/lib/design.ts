import type { Arrangement, BoothMode, DecorationId, SessionState, StripDesign, TemplateId } from "@/types/booth";

export const TEMPLATE_IDS: TemplateId[] = [
  "classic",
  "workshop",
  "wonderland",
  "romance",
  "vintage",
  "minimal",
];
export const ARRANGEMENTS: Arrangement[] = ["side-by-side", "single"];
export const DECORATIONS: DecorationId[] = ["snow", "lights", "ornaments", "stars"];

export function formatStripDate(d = new Date()): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** Pass `date` explicitly — computing "today" during render breaks prerendering. */
export function defaultDesign(hostName = "", guestName = "", date = "", arrangement: Arrangement = "side-by-side"): StripDesign {
  const single = arrangement === "single";
  return {
    template: "classic",
    background: null,
    decorations: ["snow", "lights", "ornaments"],
    hostLabel: hostName,
    guestLabel: guestName,
    date,
    message: single ? "Merry Christmas from all of us" : "Merry Christmas from us, wherever we are",
    arrangement,
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const clip = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Validates and normalises an untrusted design object. Returns null if unusable. */
export function sanitizeDesign(input: unknown): StripDesign | null {
  if (!input || typeof input !== "object") return null;
  const d = input as Record<string, unknown>;
  if (!TEMPLATE_IDS.includes(d.template as TemplateId)) return null;
  const arrangement = ARRANGEMENTS.includes(d.arrangement as Arrangement)
    ? (d.arrangement as Arrangement)
    : "side-by-side";
  const decorations = Array.isArray(d.decorations)
    ? (d.decorations.filter((x) => DECORATIONS.includes(x as DecorationId)) as DecorationId[])
    : [];
  return {
    template: d.template as TemplateId,
    background: typeof d.background === "string" && HEX.test(d.background) ? d.background : null,
    decorations: [...new Set(decorations)],
    hostLabel: clip(d.hostLabel, 32),
    guestLabel: clip(d.guestLabel, 24),
    date: clip(d.date, 32),
    message: clip(d.message, 90),
    arrangement,
  };
}

/** Same-room shoots make a single-photo strip; two-device shoots join A and B side by side. */
export const arrangementFor = (mode: BoothMode): Arrangement => (mode === "together" ? "single" : "side-by-side");

/** Everyone who needs to has finished their photos. */
export function isShootComplete(state: Pick<SessionState, "mode" | "host" | "guest"> | null | undefined): boolean {
  if (!state?.host?.completed) return false;
  return state.mode === "together" || Boolean(state.guest?.completed);
}

/** The session's saved design (or the default), always in the layout its mode needs. */
export function designFor(state: SessionState): StripDesign {
  const arrangement = arrangementFor(state.mode);
  const base =
    state.design ??
    defaultDesign(state.host?.name ?? "", state.guest?.name ?? "", formatStripDate(new Date(state.createdAt)), arrangement);
  return { ...base, arrangement };
}
