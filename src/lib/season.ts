/*
 * The photobooth is a seasonal pop-up.
 *
 * - Each photoshoot is deleted 24 hours after it's complete.
 * - Unfinished photoshoots are deleted after 7 days.
 * - The whole booth closes at midnight on 17 December (brought forward from
 *   31 December): from then on nothing
 *   can be created or viewed, and every remaining photo is wiped.
 *
 * The closing moment is an absolute instant (default: midnight New Zealand
 * time). Set NEXT_PUBLIC_BOOTH_CLOSES_AT
 * to change it, e.g. "2026-12-18T00:00:00-05:00".
 */

export const CLOSES_AT = new Date(process.env.NEXT_PUBLIC_BOOTH_CLOSES_AT || "2026-12-18T00:00:00+13:00");

export const DELETE_AFTER_COMPLETE_MS = 24 * 60 * 60 * 1000;
export const UNFINISHED_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

export function isClosed(now = Date.now()) {
  return now >= CLOSES_AT.getTime();
}

/** Never let anything outlive the closing moment. */
export function capAtClosing(ms: number) {
  return Math.min(ms, CLOSES_AT.getTime());
}

/** "Thu 31 Dec, 11:59 pm" in the viewer's own time zone. */
export function formatMoment(d: Date | string | number) {
  return new Date(d).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** The closing time shown to people: the last minute before it, so it reads as "17 Dec, 11:59 pm". */
export function formatClosing() {
  return formatMoment(CLOSES_AT.getTime() - 60_000);
}
