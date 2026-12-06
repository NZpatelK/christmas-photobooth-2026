import {
  ArrowRight,
  Camera,
  ChevronDown,
  Clock,
  Download,
  Gift,
  Lock,
  Repeat,
  Snowflake,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  Video,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { Snowfall } from "@/components/animations/Snowfall";
import { JoinForm } from "@/components/landing/JoinForm";
import { SampleStrip, TemplateThumb } from "@/components/landing/SampleStrip";
import { ChristmasLights } from "@/components/shared/ChristmasLights";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { ClosingSoonSign } from "@/components/shared/SeasonNotices";
import { TEMPLATE_LIST } from "@/lib/compose/templates";
import { POSE_PACKS } from "@/lib/poses";

const WAYS = [
  {
    icon: Video,
    title: "Live together",
    tag: "2 devices · same time",
    body: "Video call style. See each other on screen, hear each other, and snap every photo on one shared countdown.",
    best: "Long-distance couples & friends",
  },
  {
    icon: Repeat,
    title: "Take turns",
    tag: "2 devices · any time",
    body: "Take your four photos now and send the invite. They add theirs whenever they're ready — even days later.",
    best: "Different time zones",
  },
  {
    icon: Users,
    title: "Same room",
    tag: "1 device · no link",
    body: "Everyone squeezes into one camera. No invite, no waiting — just pose and print straight away.",
    best: "Couples, families & parties",
  },
];

const STEPS = [
  { icon: Wand2, title: "Choose how you'll shoot", body: "Live, taking turns, or together in one room — then pick a pose pack or go freestyle." },
  { icon: Gift, title: "Invite your partner", body: "Share a link or QR code. Leave a secret note for them to find. (Same room skips this.)" },
  { icon: Camera, title: "Strike four poses", body: "Guides on screen show where to stand, so your two halves join into one picture." },
  { icon: Download, title: "Print & keep", body: "Pick a frame, add your names and watch Santa's printer deliver your strip. Download or share it." },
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

export default function Home() {
  return (
    <main className="flex-1">
      {/* ---------------- HERO ---------------- */}
      <section className="night relative overflow-hidden text-ivory">
        <Snowfall />
        <ChristmasLights className="absolute inset-x-0 top-0 z-10" count={22} />
        <div className="relative z-10 pt-4">
          <SiteHeader light />
        </div>

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-14 px-5 pt-8 pb-24 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-14 lg:pb-32">
          <div>
            <ClosingSoonSign />
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold-300/30 bg-gold-300/10 px-4 py-1.5 text-sm text-gold-300">
              <Sparkles className="h-4 w-4" /> Santa Photobooth · Christmas 2026
            </p>
            <h1 className="font-display text-5xl leading-[1.02] font-medium tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Christmas is better <span className="gold-text italic">when shared.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/80">
              Make a festive photo strip with the people you love — live on camera from across the world, taking turns,
              or squeezed into the same room.
            </p>

            <div className="mt-9 grid gap-3 sm:max-w-2xl sm:grid-cols-2">
              <Link
                href="/create"
                className="group flex items-center gap-3 rounded-2xl bg-gradient-to-b from-gold-300 to-gold-500 p-4 text-pine-950 shadow-[0_12px_30px_-10px_rgb(201_162_74/0.8)] transition hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pine-950/10">
                  <Camera className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold">Start a photoshoot</span>
                  <span className="block text-[13px] text-pine-950/70">Ready in seconds</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 transition group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#join"
                className="group flex items-center gap-3 rounded-2xl border border-ivory/25 bg-ivory/10 p-4 text-ivory backdrop-blur transition hover:-translate-y-0.5 hover:bg-ivory/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ivory/10 text-gold-300">
                  <Ticket className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold">I have an invite</span>
                  <span className="block text-[13px] text-ivory/65">Join with your link</span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 transition group-hover:translate-x-0.5" />
              </a>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ivory/60">
              <li className="inline-flex items-center gap-1.5"><Gift className="h-4 w-4 text-gold-300" /> Free, no sign-up</li>
              <li className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4 text-gold-300" /> Private photos</li>
              <li className="inline-flex items-center gap-1.5"><Camera className="h-4 w-4 text-gold-300" /> Phones &amp; laptops</li>
            </ul>
          </div>

          <div className="relative">
            <div className="absolute inset-0 -z-10 m-auto h-72 w-72 rounded-full bg-gold-500/25 blur-3xl" />
            <SampleStrip />
          </div>
        </div>

        {/* snowy hill edge */}
        <svg className="absolute inset-x-0 bottom-0 z-10 h-16 w-full text-ivory" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden>
          <path fill="currentColor" d="M0 50 C 240 10, 480 80, 720 45 S 1200 15, 1440 50 V80 H0Z" />
        </svg>
      </section>

      {/* ---------------- THREE WAYS ---------------- */}
      <section className="mx-auto max-w-6xl px-5 pt-20 pb-8 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-script text-3xl text-cranberry-500">near or far</p>
          <h2 className="mt-1 font-display text-4xl font-medium text-pine-900 sm:text-5xl">Three ways to shoot</h2>
          <p className="mt-3 text-ink-soft">Whatever the distance, everyone ends up in the same photo strip.</p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {WAYS.map(({ icon: Icon, title, tag, body, best }) => (
            <article key={title} className="flex flex-col rounded-3xl border border-gold-500/20 bg-white/75 p-6 shadow-card backdrop-blur sm:p-7">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cranberry-600 text-ivory">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-display text-2xl text-pine-900">{title}</h3>
              <p className="mt-1 text-xs font-semibold tracking-wide text-cranberry-600 uppercase">{tag}</p>
              <p className="mt-3 flex-1 text-[15px] leading-relaxed text-ink-soft">{body}</p>
              <p className="mt-5 border-t border-pine-800/10 pt-4 text-sm text-pine-900">
                <span className="text-ink-soft">Best for:</span> {best}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* ---------------- HOW IT WORKS ---------------- */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-script text-3xl text-cranberry-500">how the magic works</p>
          <h2 className="mt-1 font-display text-4xl font-medium text-pine-900 sm:text-5xl">Four steps to your strip</h2>
        </div>
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="relative rounded-3xl border border-gold-500/20 bg-white/70 p-6 shadow-card backdrop-blur">
              <span className="absolute top-5 right-6 font-display text-5xl text-gold-500/30">{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-pine-800 text-gold-300">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 font-display text-xl text-pine-900">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- POSE PACKS ---------------- */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="rounded-[32px] border border-gold-500/25 bg-cranberry-600 p-7 text-ivory shadow-card sm:p-10">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <p className="font-script text-3xl text-gold-300">never stuck for a pose</p>
              <h2 className="font-display text-3xl font-medium sm:text-4xl">Pick a pose pack</h2>
            </div>
            <p className="max-w-sm text-ivory/75">
              Each pack gives you four ideas, with on-screen guides that line up your halves — or go freestyle.
            </p>
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {POSE_PACKS.map((p) => (
              <li key={p.id} className="rounded-2xl bg-white/10 p-4 ring-1 ring-ivory/15">
                <span className="block text-xl tracking-wider" aria-hidden>
                  {p.poses.map((x) => x.emoji).join("")}
                </span>
                <span className="mt-2 block font-medium">{p.name}</span>
                <span className="block text-[13px] text-ivory/70">{p.blurb}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- TEMPLATES ---------------- */}
      <section className="bg-pine-900 py-20 text-ivory">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-script text-3xl text-gold-300">six festive frames</p>
              <h2 className="font-display text-4xl font-medium sm:text-5xl">Dress up your memories</h2>
            </div>
            <p className="max-w-sm text-ivory/70">
              Choose a style, tweak the colours and decorations, add your names, a date and a little message.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
            {TEMPLATE_LIST.map((t, i) => (
              <figure key={t.id} className="group" style={{ ["--r" as string]: `${i % 2 ? 2 : -2}deg` }}>
                <div className="overflow-hidden rounded shadow-xl ring-1 ring-white/10 transition duration-300 group-hover:-translate-y-2 group-hover:rotate-0 [rotate:var(--r)]">
                  <TemplateThumb template={t.id} />
                </div>
                <figcaption className="mt-3 text-center">
                  <span className="block font-display text-[15px]">{t.name}</span>
                  <span className="text-xs text-ivory/60">{t.tagline}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- PRIVACY ---------------- */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-script text-3xl text-cranberry-500">your memories, kept safe</p>
          <h2 className="mt-1 font-display text-4xl font-medium text-pine-900 sm:text-5xl">Private by design</h2>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Lock, title: "Only for you two", body: "No public galleries. Photos open only through your private links." },
            { icon: Clock, title: "Gone in 24 hours", body: "Finished photoshoots are deleted a day after they're complete." },
            { icon: Trash2, title: "Delete any time", body: "Remove your photoshoot yourself with one button, whenever you like." },
            { icon: Snowflake, title: "Wiped on 31 Dec", body: "The booth closes at midnight and every photo is erased before New Year." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-3xl border border-pine-800/10 bg-white/70 p-6">
              <Icon className="h-6 w-6 text-cranberry-600" />
              <h3 className="mt-4 font-display text-lg text-pine-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- FAQ ---------------- */}
      <section className="mx-auto max-w-3xl px-5 pb-20 sm:px-8">
        <h2 className="text-center font-display text-3xl font-medium text-pine-900 sm:text-4xl">Questions &amp; answers</h2>
        <div className="mt-8 divide-y divide-pine-800/10 rounded-3xl border border-gold-500/20 bg-white/75 shadow-card">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-pine-900 [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="h-5 w-5 shrink-0 text-ink-soft transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------------- JOIN ---------------- */}
      <section id="join" className="scroll-mt-6 px-5 pb-24 sm:px-8">
        <div className="night relative mx-auto flex max-w-4xl flex-col items-center overflow-hidden rounded-[32px] px-6 py-14 text-center text-ivory shadow-card sm:px-12">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-cranberry-600 text-ivory shadow-card">
            <Ticket className="h-7 w-7" />
          </span>
          <h2 className="mt-5 font-display text-4xl font-medium">Got an invitation?</h2>
          <p className="mt-3 mb-8 max-w-md text-ivory/75">
            Someone is waiting for you in their photobooth. Paste the link they sent, or just open it — it brings you
            straight here.
          </p>
          <JoinForm />
          <p className="mt-8 text-sm text-ivory/60">
            Want to start your own instead?{" "}
            <Link href="/create" className="font-medium text-gold-300 underline-offset-4 hover:underline">
              Start a photoshoot
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
