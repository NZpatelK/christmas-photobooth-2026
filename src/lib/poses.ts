import type { BoothMode, PosePackId, Role } from "@/types/booth";

/*
 * Pose packs. Every pack has four poses.
 *
 * Two-device shoots ("turns" / "live"): in the final strip Person A (host) is
 * on the LEFT and Person B (guest) on the RIGHT, and the two photos touch at a
 * centre seam. So A poses toward the right edge of their frame and B completes
 * the pose from the left edge; `guide` draws a dashed helper across the seam.
 *
 * Same-room shoots ("together"): everyone is in one photo, so the `group`
 * prompt is used and there's no seam.
 */
export type PoseGuide = "heart" | "lean" | "kiss" | "highfive" | null;

interface PoseText {
  title: string;
  hint: string;
}

export interface Pose {
  emoji: string;
  guide: PoseGuide;
  host: PoseText;
  /** `{name}` is replaced with Person A's name */
  guest: PoseText;
  /** everyone in the same room, one photo */
  group: PoseText;
}

export interface PosePack {
  id: PosePackId;
  name: string;
  blurb: string;
  poses: Pose[];
}

export const POSE_PACKS: PosePack[] = [
  {
    id: "sweethearts",
    name: "Sweethearts",
    blurb: "Hearts, cheek to cheek, kisses",
    poses: [
      {
        emoji: "🫶",
        guide: "heart",
        host: { title: "Make half a heart", hint: "Curve one hand against the right edge of the frame — your partner will finish the heart." },
        guest: { title: "Complete the heart", hint: "Make the other half against the left edge, lined up with {name}'s hand." },
        group: { title: "Make a heart together", hint: "Each make half a heart with one hand and join them in the middle." },
      },
      {
        emoji: "😊",
        guide: "lean",
        host: { title: "Lean in, cheek to cheek", hint: "Lean toward the right edge with your biggest Christmas smile." },
        guest: { title: "Lean in to meet them", hint: "Lean toward the left edge so your cheek meets {name}'s." },
        group: { title: "Cheek to cheek", hint: "Squeeze in close — biggest Christmas smiles!" },
      },
      {
        emoji: "🤪",
        guide: null,
        host: { title: "Make a funny face", hint: "Go as silly as you like — your partner will have to copy it!" },
        guest: { title: "Copy their funny face", hint: "Mirror {name}'s silly face as closely as you can." },
        group: { title: "Funniest face wins", hint: "Everyone pull your silliest face at once." },
      },
      {
        emoji: "😘",
        guide: "kiss",
        host: { title: "Blow a kiss across the miles", hint: "Blow it toward the right edge, straight to your partner." },
        guest: { title: "Catch the kiss", hint: "Catch {name}'s kiss as it arrives at the left edge." },
        group: { title: "Mistletoe moment", hint: "A kiss on the cheek — or blow kisses at the camera." },
      },
    ],
  },
  {
    id: "besties",
    name: "Best friends",
    blurb: "High fives, cool poses, drama",
    poses: [
      {
        emoji: "🙌",
        guide: "highfive",
        host: { title: "Virtual high five", hint: "Raise your palm flat against the right edge of the frame." },
        guest: { title: "High five back", hint: "Put your palm against the left edge to meet {name}'s hand." },
        group: { title: "High five!", hint: "Everyone slap hands in the middle of the frame." },
      },
      {
        emoji: "😎",
        guide: null,
        host: { title: "Too cool for Christmas", hint: "Arms crossed, chin up, your coolest look." },
        guest: { title: "Out-cool them", hint: "Match {name}'s cool pose — but cooler." },
        group: { title: "Album cover", hint: "Strike your coolest band-photo pose." },
      },
      {
        emoji: "😱",
        guide: null,
        host: { title: "Shocked by the presents", hint: "Hands on cheeks, mouth wide open." },
        guest: { title: "Even more shocked", hint: "Look just as stunned as {name}." },
        group: { title: "Who ate the cookies?!", hint: "Everyone gasp in total shock." },
      },
      {
        emoji: "👉",
        guide: "lean",
        host: { title: "Point at your bestie", hint: "Point toward the right edge — right at them." },
        guest: { title: "Point back", hint: "Point at {name} from the left edge." },
        group: { title: "It was them!", hint: "Everyone point at one person — they know what they did." },
      },
    ],
  },
  {
    id: "family",
    name: "Family",
    blurb: "Hugs, ho ho ho, peekaboo",
    poses: [
      {
        emoji: "🤗",
        guide: "lean",
        host: { title: "Reach out for a hug", hint: "Stretch your arms toward the right edge." },
        guest: { title: "Hug them back", hint: "Wrap your arms toward the left edge to meet {name}'s hug." },
        group: { title: "Big family hug", hint: "Everyone squeeze in — nobody left out!" },
      },
      {
        emoji: "🎅",
        guide: null,
        host: { title: "Ho ho ho!", hint: "Hands on your belly, big Santa laugh." },
        guest: { title: "Ho ho ho back!", hint: "Laugh along with {name} like Santa himself." },
        group: { title: "Ho ho ho!", hint: "Everyone hold your belly and laugh like Santa." },
      },
      {
        emoji: "🙈",
        guide: null,
        host: { title: "Peekaboo", hint: "Cover your eyes and peek through your fingers." },
        guest: { title: "Peekaboo too", hint: "Peek through your fingers just like {name}." },
        group: { title: "Peekaboo!", hint: "Everyone cover your eyes and peek out." },
      },
      {
        emoji: "🫶",
        guide: "heart",
        host: { title: "Half a heart for home", hint: "Curve one hand against the right edge — they'll finish it." },
        guest: { title: "Finish the heart", hint: "Make the other half at the left edge, lined up with {name}'s." },
        group: { title: "Hearts for home", hint: "Everyone make a heart with your hands." },
      },
    ],
  },
  {
    id: "festive",
    name: "Festive fun",
    blurb: "Antlers, snowballs, cheers",
    poses: [
      {
        emoji: "🦌",
        guide: null,
        host: { title: "Reindeer antlers", hint: "Spread your fingers on your head like antlers." },
        guest: { title: "Join the herd", hint: "Make antlers just like {name}'s." },
        group: { title: "Reindeer games", hint: "Everyone make antlers — one person is Rudolph!" },
      },
      {
        emoji: "❄️",
        guide: "lean",
        host: { title: "Throw a snowball", hint: "Mid-throw toward the right edge — aim for your partner!" },
        guest: { title: "Duck!", hint: "{name}'s snowball is flying in from the left — dodge it!" },
        group: { title: "Snowball fight", hint: "Freeze mid-throw, mid-dodge, mid-laugh." },
      },
      {
        emoji: "🎁",
        guide: null,
        host: { title: "Unwrap the surprise", hint: "Hold an imaginary present and look amazed." },
        guest: { title: "What's inside?!", hint: "Look just as excited as {name}." },
        group: { title: "Best present ever", hint: "Everyone look at one imaginary gift — amazed!" },
      },
      {
        emoji: "🥂",
        guide: "highfive",
        host: { title: "Cheers!", hint: "Raise your mug toward the right edge." },
        guest: { title: "Clink!", hint: "Raise yours at the left edge to clink with {name}'s." },
        group: { title: "Cheers!", hint: "Raise your mugs together in the middle." },
      },
    ],
  },
  {
    id: "free",
    name: "Free pose",
    blurb: "No guides — any pose you like",
    poses: [1, 2, 3, 4].map((n) => {
      const text = { title: `Pose ${n} — your choice`, hint: "Anything goes! Strike whatever pose you like." };
      return { emoji: ["✨", "📸", "🎄", "⭐"][n - 1], guide: null, host: text, guest: text, group: text };
    }),
  },
];

export const POSE_PACK_IDS = POSE_PACKS.map((p) => p.id);
export const POSES_PER_PACK = 4;

export function posePack(id: PosePackId | null | undefined): PosePack {
  return POSE_PACKS.find((p) => p.id === id) ?? POSE_PACKS[0];
}

export function poseText(
  pack: PosePackId,
  index: number,
  role: Role,
  partnerName = "them",
  mode: BoothMode = "turns",
): PoseText & { emoji: string; guide: PoseGuide } {
  const poses = posePack(pack).poses;
  const p = poses[index] ?? poses[0];
  const t = mode === "together" ? p.group : p[role];
  return {
    emoji: p.emoji,
    guide: mode === "together" ? null : p.guide,
    title: t.title,
    hint: t.hint.replaceAll("{name}", partnerName),
  };
}
