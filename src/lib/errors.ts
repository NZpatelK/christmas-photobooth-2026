export type BoothErrorCode =
  | "not_found"
  | "expired"
  | "slot_taken"
  | "unauthorized"
  | "forbidden"
  | "closed"
  | "invalid"
  | "incomplete"
  | "upload_failed"
  | "network"
  | "backend_unavailable"
  | "unknown";

export class BoothError extends Error {
  constructor(
    public code: BoothErrorCode,
    message?: string,
  ) {
    super(message ?? FRIENDLY_ERRORS[code].body);
    this.name = "BoothError";
  }
}

export const FRIENDLY_ERRORS: Record<BoothErrorCode, { title: string; body: string }> = {
  not_found: {
    title: "This sleigh took a wrong turn",
    body: "We couldn't find that Christmas photoshoot. Double-check the invitation link, or start a new one.",
  },
  expired: {
    title: "This invitation has melted away",
    body: "Photoshoots are deleted 24 hours after they're finished (or after 7 days if never finished), and this one is gone. Start a fresh one any time.",
  },
  slot_taken: {
    title: "This booth is already full",
    body: "Two people have already joined this photoshoot. Each invitation is for one special person.",
  },
  unauthorized: {
    title: "The elves don't recognise this device",
    body: "Only the person who joined on this device can add photos here. Open the invitation link to join.",
  },
  closed: {
    title: "The Christmas photobooth has closed",
    body: "Santa packed up the booth at midnight on 31 December and every photo was wiped. Thank you for sharing Christmas with us — see you next year!",
  },
  forbidden: {
    title: "That request came from the wrong chimney",
    body: "For your safety, the photobooth only accepts changes made on this website.",
  },
  invalid: {
    title: "Something looks a little off",
    body: "Please check what you entered and try again.",
  },
  incomplete: {
    title: "The photo strip isn't finished yet",
    body: "Both of you need to take all four photos before the printer can warm up.",
  },
  upload_failed: {
    title: "A photo slipped off the sleigh",
    body: "One of your photos didn't upload. Check your connection and tap retry.",
  },
  network: {
    title: "The North Pole signal is weak",
    body: "We lost the connection. Check your internet and we'll try again automatically.",
  },
  backend_unavailable: {
    title: "Santa's workshop is closed",
    body: "The photobooth server isn't configured yet. See the README to connect Supabase.",
  },
  unknown: {
    title: "A snowflake got in the gears",
    body: "Something unexpected happened. Please try again in a moment.",
  },
};

export function toBoothError(err: unknown): BoothError {
  if (err instanceof BoothError) return err;
  if (err instanceof TypeError) return new BoothError("network"); // fetch failures
  return new BoothError("unknown");
}

export const STATUS_FOR_CODE: Record<BoothErrorCode, number> = {
  not_found: 404,
  expired: 410,
  slot_taken: 409,
  unauthorized: 403,
  forbidden: 403,
  closed: 410,
  invalid: 400,
  incomplete: 409,
  upload_failed: 502,
  network: 503,
  backend_unavailable: 503,
  unknown: 500,
};
