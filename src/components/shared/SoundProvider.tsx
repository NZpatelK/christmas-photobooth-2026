"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sfx, startMusic, stopMusic } from "@/lib/audio";

type Sfx = keyof typeof sfx;

interface SoundCtx {
  musicOn: boolean;
  effectsOn: boolean;
  toggleMusic: () => void;
  toggleEffects: () => void;
  play: (name: Sfx, ...args: number[]) => void;
}

const Ctx = createContext<SoundCtx | null>(null);
const PREF_KEY = "xmas-booth:sound";

export function SoundProvider({ children }: { children: React.ReactNode }) {
  const [musicOn, setMusicOn] = useState(false); // never autoplay
  const [effectsOn, setEffectsOn] = useState(true);

  useEffect(() => {
    try {
      const pref = JSON.parse(localStorage.getItem(PREF_KEY) ?? "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (pref.effectsOn === false) setEffectsOn(false);
    } catch {}
  }, []);

  const toggleMusic = useCallback(() => {
    if (musicOn) stopMusic();
    else startMusic(); // called from a click → allowed by autoplay policy
    setMusicOn(!musicOn);
  }, [musicOn]);

  const toggleEffects = useCallback(() => {
    localStorage.setItem(PREF_KEY, JSON.stringify({ effectsOn: !effectsOn }));
    setEffectsOn(!effectsOn);
  }, [effectsOn]);

  const play = useCallback(
    (name: Sfx, ...args: number[]) => {
      if (!effectsOn) return;
      try {
        (sfx[name] as (...a: number[]) => void)(...args);
      } catch {}
    },
    [effectsOn],
  );

  const value = useMemo(
    () => ({ musicOn, effectsOn, toggleMusic, toggleEffects, play }),
    [musicOn, effectsOn, toggleMusic, toggleEffects, play],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSound() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSound must be used inside SoundProvider");
  return v;
}
