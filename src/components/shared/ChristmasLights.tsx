/** A gently sagging garland of glowing bulbs. Pure CSS animation (server-safe). */
const COLORS = ["#e8cf86", "#c42a45", "#7fc8a9", "#f4a259", "#e8cf86", "#ec8a99"];

export function ChristmasLights({ count = 18, className = "" }: { count?: number; className?: string }) {
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const sag = Math.sin(t * Math.PI * 3) * 0.5 + 0.5; // three swoops
    return { i, x: t * 100, y: 6 + sag * 16, color: COLORS[i % COLORS.length] };
  });
  const path = bulbs.map((b, i) => `${i === 0 ? "M" : "L"} ${b.x} ${b.y - 4}`).join(" ");
  return (
    <div aria-hidden className={`pointer-events-none relative h-10 w-full ${className}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 30" preserveAspectRatio="none">
        <path d={path} stroke="#1d3b2f" strokeWidth="0.35" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
      {bulbs.map((b) => (
        <span
          key={b.i}
          className="absolute block h-3 w-2 -translate-x-1/2 rounded-b-full rounded-t-[40%] animate-twinkle"
          style={{
            left: `${b.x}%`,
            top: `${(b.y / 30) * 100}%`,
            background: b.color,
            boxShadow: `0 0 10px 2px ${b.color}99`,
            animationDelay: `${(b.i % 5) * 0.37}s`,
          }}
        />
      ))}
    </div>
  );
}
