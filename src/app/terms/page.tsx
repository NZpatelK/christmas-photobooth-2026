import type { Metadata } from "next";
import { SiteHeader } from "@/components/shared/SiteHeader";

export const metadata: Metadata = { title: "Terms, privacy & copyright" };

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Copyright",
    body: [
      "Santa Photobooth — its name, branding, look and feel, illustrations, photo-strip templates, text and source code — is © 2026 Karan Patel NZ. All rights reserved.",
      "You may not copy, clone, republish, resell or create derivative versions of the website or its assets without written permission.",
      "The photos you take belong to you. Photo strips carry a small “Santa Photobooth” mark; please leave it in place when sharing.",
    ],
  },
  {
    title: "Your photos & privacy",
    body: [
      "There are no accounts and no advertising trackers. We only store the names you type, your photos and a short note, and only to make your photo strip.",
      "Photos are private: they can only be seen through your secret booth link and the invitation you choose to share. The first person to open your invitation becomes your partner, so share it only with them.",
      "Live video goes directly between the two devices. The messages used to connect you are end-to-end encrypted.",
    ],
  },
  {
    title: "When your data is deleted",
    body: [
      "A finished photoshoot is deleted 24 hours after it is complete. Download your strip before then.",
      "An unfinished photoshoot is deleted after 7 days.",
      "You can delete a photoshoot yourself at any time from the booth.",
      "Santa Photobooth closes at midnight on 31 December. Every photo and all data are wiped before the New Year.",
    ],
  },
  {
    title: "Fair use",
    body: [
      "Please be kind: don't upload photos of people without their permission, or anything unlawful, hateful or explicit.",
      "The service is offered free, as is, for the festive season. We may remove content or end sessions that break these terms.",
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="flex-1">
      <div className="pt-4">
        <SiteHeader />
      </div>
      <article className="mx-auto max-w-3xl px-5 pt-6 pb-20 sm:px-8">
        <p className="font-script text-3xl text-cranberry-500">the small print</p>
        <h1 className="font-display text-4xl font-medium text-pine-900 sm:text-5xl">Terms, privacy &amp; copyright</h1>
        <p className="mt-3 text-ink-soft">The short, friendly version of how Santa Photobooth works.</p>
        <div className="mt-10 space-y-6">
          {SECTIONS.map((s) => (
            <section key={s.title} className="rounded-3xl border border-gold-500/20 bg-white/70 p-6 shadow-card sm:p-8">
              <h2 className="font-display text-2xl text-pine-900">{s.title}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-ink-soft marker:text-cranberry-500">
                {s.body.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
