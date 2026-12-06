import type { Metadata } from "next";
import { CreateForm } from "@/components/photobooth/CreateForm";
import { SiteHeader } from "@/components/shared/SiteHeader";
import { ChristmasLights } from "@/components/shared/ChristmasLights";
import { DemoModeBanner } from "@/components/shared/Notices";

export const metadata: Metadata = { title: "Start your Christmas photoshoot" };

export default function CreatePage() {
  return (
    <main className="relative flex-1">
      <ChristmasLights className="absolute inset-x-0 top-0" count={20} />
      <div className="pt-4">
        <SiteHeader />
      </div>
      <div className="mx-auto max-w-5xl px-4 pt-4 pb-20 sm:px-8">
        <header className="mx-auto mb-8 max-w-2xl text-center">
          <p className="font-script text-3xl text-cranberry-500">let&rsquo;s begin</p>
          <h1 className="font-display text-4xl leading-tight font-medium text-pine-900 text-balance sm:text-5xl">
            Start your Christmas photoshoot
          </h1>
          <p className="mt-3 text-lg text-ink-soft text-balance">
            Four photos, one festive strip — whether you&rsquo;re miles apart or right next to each other.
          </p>
        </header>
        <DemoModeBanner />
        <CreateForm />
      </div>
    </main>
  );
}
