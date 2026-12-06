import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "gold" | "ghost" | "outline" | "light";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] select-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-cranberry-600 text-ivory shadow-[0_8px_24px_-8px_rgb(165_29_56/0.7)] hover:bg-cranberry-500 hover:-translate-y-0.5",
  gold: "bg-gradient-to-b from-gold-300 to-gold-500 text-pine-950 shadow-[0_8px_24px_-8px_rgb(201_162_74/0.8)] hover:brightness-105 hover:-translate-y-0.5",
  ghost: "text-current hover:bg-black/5",
  outline: "border border-pine-800/25 bg-white/60 text-pine-900 backdrop-blur hover:border-pine-800/50 hover:bg-white",
  light: "border border-ivory/30 bg-ivory/10 text-ivory backdrop-blur hover:bg-ivory/20",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-6 text-[15px]",
  lg: "h-14 px-8 text-base",
};

interface Common {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: Common & ComponentProps<"button">) {
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: Common & ComponentProps<typeof Link>) {
  return <Link className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}
