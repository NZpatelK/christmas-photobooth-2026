"use client";

import Link from "next/link";
import { Bell, BellOff, Music, Music2 } from "lucide-react";
import { useSound } from "./SoundProvider";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`group inline-flex items-center gap-2.5 ${light ? "text-ivory" : "text-pine-900"}`}>
      <span className="relative grid h-9 w-9 place-items-center rounded-full bg-cranberry-600 text-gold-300 shadow-card transition-transform group-hover:rotate-12">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
          <path d="M12 2l2.4 5.6L20 8.3l-4.4 3.9 1.3 5.8L12 15l-4.9 3 1.3-5.8L4 8.3l5.6-.7z" />
        </svg>
      </span>
      <span className="font-display text-lg leading-none">
        Santa Photobooth
        <span className={`mt-0.5 block text-[11px] tracking-[0.14em] uppercase ${light ? "text-gold-300" : "text-cranberry-500"}`}>
          by Karan Patel NZ
        </span>
      </span>
    </Link>
  );
}

export function SoundToggles({ light = false }: { light?: boolean }) {
  const { musicOn, effectsOn, toggleMusic, toggleEffects } = useSound();
  const cls = `grid h-10 w-10 place-items-center rounded-full border transition-colors ${
    light ? "border-ivory/25 text-ivory hover:bg-ivory/10" : "border-pine-800/15 text-pine-800 hover:bg-pine-800/5"
  }`;
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggleMusic}
        className={`${cls} ${musicOn ? (light ? "bg-ivory/15" : "bg-pine-800/10") : ""}`}
        aria-pressed={musicOn}
        aria-label={musicOn ? "Turn music off" : "Play gentle Christmas music"}
        title={musicOn ? "Music on" : "Music off"}
      >
        {musicOn ? <Music2 className="h-4 w-4 animate-pulse" /> : <Music className="h-4 w-4 opacity-70" />}
      </button>
      <button
        type="button"
        onClick={toggleEffects}
        className={cls}
        aria-pressed={effectsOn}
        aria-label={effectsOn ? "Mute sound effects" : "Turn sound effects on"}
        title={effectsOn ? "Sound effects on" : "Sound effects off"}
      >
        {effectsOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 opacity-70" />}
      </button>
    </div>
  );
}

export function SiteHeader({ light = false }: { light?: boolean }) {
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
      <Logo light={light} />
      <SoundToggles light={light} />
    </header>
  );
}
