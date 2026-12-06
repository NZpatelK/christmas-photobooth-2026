"use client";

import { Check } from "lucide-react";
import { TEMPLATE_LIST, TEMPLATES } from "@/lib/compose/templates";
import { formatStripDate } from "@/lib/design";
import type { DecorationId, StripDesign } from "@/types/booth";

const DECOS: { id: DecorationId; label: string; icon: string }[] = [
  { id: "snow", label: "Snowflakes", icon: "❄" },
  { id: "lights", label: "Fairy lights", icon: "💡" },
  { id: "ornaments", label: "Ornaments", icon: "🎄" },
  { id: "stars", label: "Sparkles", icon: "✦" },
];


const input =
  "w-full rounded-xl border border-pine-800/15 bg-white px-3.5 py-2.5 text-[15px] outline-none transition focus:border-gold-500 focus:ring-2 focus:ring-gold-500/30";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-xs font-semibold tracking-[0.18em] text-pine-700 uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}

export function DesignControls({ design, onChange }: { design: StripDesign; onChange: (d: StripDesign) => void }) {
  const set = <K extends keyof StripDesign>(k: K, v: StripDesign[K]) => onChange({ ...design, [k]: v });
  const t = TEMPLATES[design.template];

  return (
    <div className="space-y-8">
      <Section title="Template">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {TEMPLATE_LIST.map((tpl) => {
            const active = tpl.id === design.template;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onChange({ ...design, template: tpl.id, background: null })}
                aria-pressed={active}
                className={`group relative overflow-hidden rounded-2xl border p-2 text-left transition ${
                  active ? "border-cranberry-500 bg-white shadow-card ring-2 ring-cranberry-500/30" : "border-pine-800/10 bg-white/60 hover:bg-white"
                }`}
              >
                <span
                  className="block h-14 rounded-xl"
                  style={{
                    background: `linear-gradient(135deg, ${tpl.defaultBg} 0%, ${tpl.defaultBg} 55%, ${tpl.accent} 55%, ${tpl.accent} 62%, ${tpl.swatches[1]} 62%)`,
                  }}
                />
                <span className="mt-2 block text-sm leading-tight font-medium text-pine-900">{tpl.name}</span>
                <span className="block text-[11px] text-ink-soft">{tpl.tagline}</span>
                {active && (
                  <span className="absolute top-3 right-3 grid h-5 w-5 place-items-center rounded-full bg-cranberry-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Background colour">
        <div className="flex flex-wrap items-center gap-2.5">
          {t.swatches.map((c, i) => {
            const active = (design.background ?? t.defaultBg) === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => set("background", i === 0 ? null : c)}
                className={`h-10 w-10 rounded-full border-2 shadow-sm transition ${active ? "scale-110 border-cranberry-500" : "border-white"}`}
                style={{ background: c }}
                aria-label={`Background ${c}${i === 0 ? " (template default)" : ""}`}
                aria-pressed={active}
              />
            );
          })}
          <label className="relative grid h-10 w-10 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-dashed border-pine-800/30 text-xs text-ink-soft" title="Custom colour">
            +
            <input
              type="color"
              value={design.background ?? t.defaultBg}
              onChange={(e) => set("background", e.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
              aria-label="Custom background colour"
            />
          </label>
        </div>
      </Section>

      <Section title="Decorations">
        <div className="flex flex-wrap gap-2">
          {DECOS.map((d) => {
            const on = design.decorations.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  set("decorations", on ? design.decorations.filter((x) => x !== d.id) : [...design.decorations, d.id])
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition ${
                  on ? "border-pine-700 bg-pine-800 text-ivory" : "border-pine-800/15 bg-white text-ink-soft hover:border-pine-800/40"
                }`}
              >
                <span aria-hidden>{d.icon}</span> {d.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Names">
        {design.arrangement === "single" ? (
          <input className={input} maxLength={32} value={design.hostLabel} onChange={(e) => set("hostLabel", e.target.value)} aria-label="Names on the strip" placeholder="e.g. The Patel Family" />
        ) : (
        <div className="grid grid-cols-2 gap-3">
          <input className={input} maxLength={24} value={design.hostLabel} onChange={(e) => set("hostLabel", e.target.value)} aria-label="First name on the strip" placeholder="First name" />
          <input className={input} maxLength={24} value={design.guestLabel} onChange={(e) => set("guestLabel", e.target.value)} aria-label="Second name on the strip" placeholder="Second name" />
        </div>
        )}
      </Section>

      <Section title="Date">
        <div className="flex gap-2">
          <input className={input} maxLength={32} value={design.date} onChange={(e) => set("date", e.target.value)} aria-label="Date on the strip" placeholder="Leave blank to hide" />
          <button type="button" onClick={() => set("date", formatStripDate())} className="shrink-0 rounded-xl border border-pine-800/15 bg-white px-3 text-sm text-pine-800 hover:bg-cream">
            Today
          </button>
        </div>
      </Section>

      <Section title="Christmas message">
        <textarea
          className={`${input} resize-none font-hand text-xl`}
          rows={2}
          maxLength={90}
          value={design.message}
          onChange={(e) => set("message", e.target.value)}
          aria-label="Christmas message"
          placeholder="Write something from both of you"
        />
        <p className="-mt-2 text-right text-xs text-ink-soft">{design.message.length}/90</p>
      </Section>

    </div>
  );
}
