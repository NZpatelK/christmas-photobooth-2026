import {
  ArrowRight,
  Camera,
  Download,
  Gift,
  Plus,
  Repeat,
  Ticket as TicketIcon,
  Users,
  Video,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { JoinForm } from "@/components/landing/JoinForm";
import {
  Clothesline,
  ContactSheet,
  FilmStrip,
  MarqueeSign,
  PhotoBooth,
  Receipt,
  Ticket,
} from "@/components/landing/HomeParts";
import {
  MotionRoot,
  Reveal,
  Squiggle,
  Stagger,
  StaggerItem,
  Ticker,
  WordsIn,
} from "@/components/landing/Motion";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { ClosingSoonSign } from "@/components/shared/SeasonNotices";
import { TEMPLATE_LIST } from "@/lib/compose/templates";
import { POSE_PACKS } from "@/lib/poses";

const WAYS = [
  {
    no: "01",
    admit: "Admit 2",
    icon: <Video className="h-5 w-5" />,
    title: "Live together",
    tag: "2 devices · same time",
    body: "Like a video call. See and hear each other, then snap every photo on one shared countdown.",
    best: "Long-distance couples & friends",
    tone: "red" as const,
  },
  {
    no: "02",
    admit: "Admit 2",
    icon: <Repeat className="h-5 w-5" />,
    title: "Take turns",
    tag: "2 devices · any time",
    body: "Take your four photos now and send the invite. They add theirs whenever they're ready — even days later.",
    best: "Different time zones",
    tone: "green" as const,
  },
  {
    no: "03",
    admit: "Admit all",
    icon: <Users className="h-5 w-5" />,
    title: "Same room",
    tag: "1 device · no link",
    body: "Everyone squeezes into one camera. No invite, no waiting — just pose and print straight away.",
    best: "Couples, families & parties",
    tone: "gold" as const,
  },
];

const STEPS = [
  {
    icon: <Wand2 className="h-5 w-5" />,
    title: "Choose your booth",
    body: "Live, taking turns, or in one room — then pick a pose pack or go freestyle.",
  },
  {
    icon: <Gift className="h-5 w-5" />,
    title: "Invite them in",
    body: "Share a link or QR code, with a secret note to find. Same room skips this.",
  },
  {
    icon: <Camera className="h-5 w-5" />,
    title: "Strike four poses",
    body: "On-screen guides line you up, so your two halves join into one picture.",
  },
  {
    icon: <Download className="h-5 w-5" />,
    title: "Print & keep",
    body: "Pick a frame, add your names, and watch Santa's printer deliver your strip.",
  },
];

const RECEIPT: [string, string][] = [
  ["Photos seen by", "Only you"],
  ["Accounts", "None"],
  ["Ads & trackers", "None"],
  ["Kept after finish", "24 hrs"],
  ["Delete", "Any time"],
  ["Booth closes", "31 Dec"],
  ["After that", "All wiped"],
];

const FAQ = [
  {
    q: "Does it cost anything, or need an account?",
    a: "No. Santa Photobooth is free, with no sign-up or app to install. It works in the browser on phones, tablets and laptops.",
  },
  {
    q: "What does my partner need?",
    a: "Just the invitation link (or QR code) and a device with a camera. For Live together, you both need to be online at the same time.",
  },
  {
    q: "Who can see our photos?",
    a: "Only the two of you. Photos are private, never public, and live video goes straight between your devices.",
  },
  {
    q: "How long are photos kept?",
    a: "A finished photoshoot is deleted 24 hours after it's complete, and an unfinished one after 7 days. You can delete it yourself any time. Download your strip to keep it forever.",
  },
  {
    q: "What happens after Christmas?",
    a: "Santa Photobooth closes at midnight on 31 December and every photo and all data are wiped before the New Year.",
  },
];

const halftone =
  "bg-[radial-gradient(rgb(43_32_27/0.09)_1px,transparent_1.4px)] [background-size:16px_16px]";

export default function Home() {
  return (
    <MotionRoot>
      <main className="flex-1 overflow-x-clip">
        {/* ---------------- HERO ---------------- */}
        <section className={`relative ${halftone}`}>
          <div className="pt-4">
            <SiteHeader />
          </div>

          <div className="mx-auto grid max-w-6xl items-start gap-16 px-5 pt-6 pb-20 sm:px-8 lg:grid-cols-[1.2fr_1fr] lg:pt-12 lg:pb-24">
            <div>
              <ClosingSoonSign />
              <Reveal
                from="down"
                className="mb-6 inline-flex items-center gap-3 rounded-full border-2 border-ink bg-ivory px-4 py-1.5 font-mono text-xs tracking-[0.2em] uppercase"
              >
                <span className="h-2 w-2 animate-pulse rounded-full bg-cranberry-500" />
                Now open · Christmas 2026
              </Reveal>
              <h1 className="poster text-[3.6rem] text-ink sm:text-[5.2rem] lg:text-[6rem]">
                <WordsIn text="Strike a pose" className="block" delay={0.1} />
                <WordsIn
                  text="together,"
                  className="block text-cranberry-500"
                  delay={0.35}
                />
                <span className="relative inline-block">
                  <WordsIn
                    text="from anywhere."
                    className="block"
                    delay={0.55}
                  />
                  <Squiggle />
                </span>
              </h1>
              <Reveal
                delay={0.85}
                as="p"
                className="mt-7 max-w-lg text-lg leading-relaxed text-ink-soft"
              >
                Santa&rsquo;s photobooth for the people you love. Pose live from
                opposite sides of the world, take turns, or squeeze into one
                camera — and print one festive photo strip together.
              </Reveal>

              <Stagger
                onLoad
                gap={0.15}
                className="mt-9 flex flex-col gap-3 sm:flex-row"
              >
                <StaggerItem from="up">
                  <Link
                    href="/create"
                    className="group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-cranberry-500 px-7 text-base font-semibold text-ivory shadow-[4px_4px_0_#2b201b] transition hover:-translate-y-0.5 hover:shadow-[6px_6px_0_#2b201b] active:translate-y-0 active:shadow-[2px_2px_0_#2b201b] sm:w-auto"
                  >
                    <Camera className="h-5 w-5" /> Start a photoshoot
                    <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
                  </Link>
                </StaggerItem>
                <StaggerItem from="up">
                  <a
                    href="#join"
                    className="group inline-flex h-14 w-full items-center justify-center gap-3 rounded-full border-2 border-ink bg-ivory px-7 text-base font-semibold text-ink transition hover:-translate-y-0.5 hover:bg-white sm:w-auto"
                  >
                    <TicketIcon className="h-5 w-5 text-cranberry-500" /> I have
                    an invite
                  </a>
                </StaggerItem>
              </Stagger>

              <Reveal
                delay={1.2}
                as="p"
                className="mt-7 font-mono text-xs tracking-[0.2em] text-ink-soft uppercase"
              >
                Free · No sign-up · Private · Phones &amp; laptops
              </Reveal>
            </div>

            <div className="relative pt-4 lg:pt-0">
              <PhotoBooth />
            </div>
          </div>
        </section>

        <Ticker
          items={[
            "Strike a pose",
            "Live together",
            "Take turns",
            "Same room",
            "Santa's printer",
            "Free & private",
          ]}
        />

        {/* ---------------- THREE WAYS: TICKETS ---------------- */}
        <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
          <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="poster text-6xl text-ink sm:text-7xl">
              Pick your
              <br />
              <span className="text-cranberry-500">ticket</span>
            </h2>
            <p className="max-w-sm text-ink-soft">
              Three ways into the booth. Whatever the distance, everyone ends up
              in the same photo strip.
            </p>
          </Reveal>
          <Stagger gap={0.15} className="mt-12 grid gap-6 md:grid-cols-3">
            {WAYS.map((w, i) => (
              <StaggerItem
                key={w.title}
                hover
                className={i === 1 ? "md:translate-y-6" : ""}
              >
                <Ticket {...w} />
              </StaggerItem>
            ))}
          </Stagger>
        </section>

        {/* ---------------- HOW IT WORKS: FILM STRIP ---------------- */}
        <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <Reveal className="mb-10 text-center">
            <p className="font-mono text-xs tracking-[0.3em] text-cranberry-500 uppercase">
              How it works
            </p>
            <h2 className="poster mt-2 text-5xl text-ink sm:text-6xl">
              Four frames to your strip
            </h2>
          </Reveal>
          <Reveal from="zoom">
            <FilmStrip frames={STEPS} />
          </Reveal>
        </section>

        {/* ---------------- POSE PACKS: CONTACT SHEET ---------------- */}
        <section className="bg-cream py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_2fr] lg:items-center">
            <Reveal from="left">
              <p className="font-mono text-xs tracking-[0.3em] text-cranberry-500 uppercase">
                Never stuck for a pose
              </p>
              <h2 className="poster mt-2 text-6xl text-ink">Five pose packs</h2>
              <p className="mt-4 text-ink-soft">
                Four ideas in every pack, with on-screen guides that line up
                your halves — a heart, a high five, a kiss across the miles. Or
                go freestyle.
              </p>
              <Link
                href="/create"
                className="mt-6 inline-flex items-center gap-2 font-semibold text-cranberry-600 underline decoration-2 underline-offset-4 hover:text-cranberry-500"
              >
                Choose yours <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
            <Reveal from="right">
              <ContactSheet
                packs={POSE_PACKS.map((p) => ({
                  id: p.id,
                  name: p.name,
                  blurb: p.blurb,
                  emojis: p.poses.map((x) => x.emoji),
                }))}
              />
            </Reveal>
          </div>
        </section>

        {/* ---------------- TEMPLATES: CLOTHESLINE ---------------- */}
        <section className="bg-ink py-24 text-ivory">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <Reveal className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-xs tracking-[0.3em] text-gold-300 uppercase">
                  Fresh from the darkroom
                </p>
                <h2 className="poster mt-2 text-6xl">Six frames, drying</h2>
              </div>
              <p className="max-w-sm text-ivory/70">
                Pick a style, tweak the colours and decorations, then add your
                names, a date and a little message.
              </p>
            </Reveal>
            <Clothesline
              items={TEMPLATE_LIST.map((t) => ({
                id: t.id,
                name: t.name,
                tagline: t.tagline,
              }))}
            />
          </div>
        </section>

        {/* ---------------- PRIVACY: RECEIPT ---------------- */}
        <section className="relative overflow-hidden bg-ivory bg-[repeating-linear-gradient(to_bottom,transparent_0_35px,rgb(23_82_62/0.1)_35px_36px)] pt-24 pb-32">
          {/* notebook margin line */}
          <div
            aria-hidden
            className="absolute inset-y-0 left-[max(1.25rem,calc(50%-37.5rem))] hidden w-[2px] bg-cranberry-500/30 lg:block"
          />
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
            <Reveal from="left">
              <p className="font-mono text-xs tracking-[0.3em] text-cranberry-500 uppercase">
                The fine print
              </p>
              <h2 className="poster mt-2 text-6xl text-ink sm:text-7xl">
                Private
                <br />
                by design
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
                No public galleries, no accounts and no trackers. Your photos
                open only through your private links, are deleted a day after
                you finish, and everything is wiped when the booth closes on 31
                December.
              </p>
              <Link
                href="/terms"
                className="mt-6 inline-flex items-center gap-2 font-semibold text-ink underline decoration-cranberry-500 decoration-2 underline-offset-4"
              >
                Read the terms &amp; privacy <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
            <Receipt lines={RECEIPT} />
          </div>
        </section>

        {/* ---------------- FAQ ---------------- */}
        <section className="snowfall relative bg-pine-900 pt-20 pb-28 text-ivory">
          {/* snowdrift where the notebook paper meets the night */}
          <svg
            aria-hidden
            viewBox="0 0 1200 60"
            preserveAspectRatio="none"
            className="absolute inset-x-0 -top-px h-10 w-full sm:h-14"
          >
            <path
              d="M0 0 H1200 V22 C1140 46 1080 18 1010 34 C930 54 880 20 800 30 C720 42 660 56 590 36 C520 16 470 44 390 40 C310 36 270 14 190 30 C120 44 60 24 0 40 Z"
              fill="#fbf6ec"
            />
          </svg>
          <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
            <Reveal>
              <h2 className="poster text-6xl text-ivory sm:text-7xl">
                Got
                <br />
                <span className="text-gold-300">questions?</span>
              </h2>
              <p className="mt-4 max-w-xs text-ivory/65">
                Quick answers before you step into the booth.
              </p>
            </Reveal>
            <Stagger gap={0.08} className="border-t-2 border-ivory/30">
              {FAQ.map(({ q, a }, i) => (
                <StaggerItem
                  key={q}
                  from="right"
                  className="border-b-2 border-ivory/30"
                >
                  <details className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center gap-4 text-lg font-semibold text-ivory [&::-webkit-details-marker]:hidden">
                      <span className="font-mono text-sm text-gold-300">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1">{q}</span>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ivory/60 transition group-open:rotate-45 group-open:border-cranberry-500 group-open:bg-cranberry-500 group-open:text-ivory">
                        <Plus className="h-4 w-4" />
                      </span>
                    </summary>
                    <p className="mt-3 pr-12 pl-9 text-[15px] leading-relaxed text-ivory/70">
                      {a}
                    </p>
                  </details>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
          {/* Christmas bunting hanging off the bottom edge */}
          <div
            aria-hidden
            className="absolute inset-x-0 top-full z-10 flex justify-center overflow-hidden"
          >
            {Array.from({ length: 90 }, (_, i) => (
              <span
                key={i}
                className="mx-[3px] block h-6 w-6 shrink-0 [clip-path:polygon(0_0,100%_0,50%_100%)]"
                style={{
                  background: ["#c42a45", "#e8cf86", "#fbf6ec", "#17523e"][
                    i % 4
                  ],
                }}
              />
            ))}
          </div>
        </section>

        {/* ---------------- JOIN: BIG TICKET ---------------- */}
        <section
          id="join"
          className="scroll-mt-6 bg-cream bg-[repeating-linear-gradient(-45deg,rgb(196_42_69/0.07)_0_24px,transparent_24px_48px)] px-5 pt-24 pb-24 sm:px-8"
        >
          <Reveal from="zoom" className="mx-auto max-w-5xl">
            <div className="ticket flex flex-col overflow-hidden rounded-3xl bg-cranberry-500 text-ivory shadow-card md:flex-row">
              <div className="flex-1 p-8 sm:p-12">
                <p className="font-mono text-xs tracking-[0.3em] text-gold-300 uppercase">
                  Got an invitation?
                </p>
                <h2 className="poster mt-2 text-5xl sm:text-6xl">
                  Someone saved you a spot
                </h2>
                <p className="mt-3 mb-7 max-w-md text-ivory/80">
                  Paste the link they sent you — or just open it, and it brings
                  you straight into their booth.
                </p>
                <JoinForm />
              </div>
              <div className="flex items-center justify-center border-t-2 border-dashed border-ivory/40 bg-cranberry-600 p-8 md:w-60 md:border-t-0 md:border-l-2">
                <MarqueeSign className="w-full max-w-[200px]">
                  <p className="poster text-3xl text-gold-300">Admit one</p>
                  <p className="mt-1 font-mono text-[10px] tracking-[0.25em] text-ivory/70 uppercase">
                    or start your own
                  </p>
                  <Link
                    href="/create"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap text-ivory underline underline-offset-4"
                  >
                    New photoshoot <ArrowRight className="h-4 w-4" />
                  </Link>
                </MarqueeSign>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
    </MotionRoot>
  );
}
