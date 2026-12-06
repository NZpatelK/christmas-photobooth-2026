export type Role = "host" | "guest";

export const PHOTOS_PER_PERSON = 4;

/**
 * "turns"    — Person A shoots first, then sends an invitation for Person B.
 * "live"     — both are on camera at the same time (video link + shared countdown).
 * "together" — a couple or group in the same room, one device, no invitation.
 */
export type BoothMode = "turns" | "live" | "together";

/** Which set of pose prompts the booth shows ("free" = no guides at all). */
export type PosePackId = "sweethearts" | "besties" | "family" | "festive" | "free";

export type SessionStatus =
  | "waiting_host" // Person A is still taking photos
  | "waiting_guest" // Person A done, invitation not yet accepted
  | "guest_shooting" // Person B joined and is taking photos
  | "ready"; // both halves complete

export interface PhotoView {
  slot: number;
  /** Stable key for this exact photo version (changes when retaken). */
  key: string;
  url: string;
}

export interface ParticipantView {
  id: string;
  role: Role;
  name: string;
  completed: boolean;
  /** Always length PHOTOS_PER_PERSON; null where no photo exists yet. */
  photos: (PhotoView | null)[];
}

export type TemplateId =
  | "classic"
  | "workshop"
  | "wonderland"
  | "romance"
  | "vintage"
  | "minimal";

/**
 * "side-by-side": A and B joined in each row (two devices).
 * "single": one full-width photo per row (everyone in the same room).
 */
export type Arrangement = "side-by-side" | "single";

export type DecorationId = "snow" | "lights" | "ornaments" | "stars";

export interface StripDesign {
  template: TemplateId;
  /** Background override; null = template default. */
  background: string | null;
  decorations: DecorationId[];
  hostLabel: string;
  guestLabel: string;
  date: string;
  message: string;
  arrangement: Arrangement;
}

export interface SessionState {
  id: string;
  title: string;
  hostNote: string | null;
  mode: BoothMode;
  posePack: PosePackId;
  status: SessionStatus;
  /** set once the photoshoot is complete: everything is deleted 24 hours later */
  completedAt: string | null;
  createdAt: string;
  expiresAt: string;
  design: StripDesign | null;
  host: ParticipantView | null;
  guest: ParticipantView | null;
}

/** Secret identity kept only on the participant's own device. */
export interface Identity {
  sessionId: string;
  participantId: string;
  role: Role;
  name: string;
  token: string;
}

export interface CreateSessionInput {
  hostName: string;
  title?: string;
  hostNote?: string;
  mode?: BoothMode;
  posePack?: PosePackId;
}
