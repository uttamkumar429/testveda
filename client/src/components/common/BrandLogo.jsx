import { useId } from "react";

const SIZE_MAP = {
  sm: { icon: "h-9 w-9", text: "text-xl", sub: "text-[11px]" },
  sidebar: { icon: "h-11 w-11", text: "text-2xl", sub: "text-xs" },
  md: { icon: "h-11 w-11", text: "text-2xl", sub: "text-xs" },
  lg: { icon: "h-13 w-13", text: "text-3xl", sub: "text-sm" },
};

function BrandLogo({
  size = "md",
  theme = "light",
  subtitle = "",
  badge = "",
  className = "",
}) {
  const uid = useId().replace(/:/g, "");
  const s = SIZE_MAP[size] || SIZE_MAP.md;

  const isDark = theme === "dark";
  const firstWordClass = isDark
    ? "text-white"
    : "text-slate-900 dark:text-white";
  const secondWordClass = isDark
    ? "bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 bg-clip-text text-transparent"
    : "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 bg-clip-text text-transparent dark:from-amber-300 dark:via-yellow-300 dark:to-orange-400";
  const subtitleClass = isDark
    ? "text-slate-300"
    : "text-slate-500 dark:text-slate-400";

  return (
    <div
      className={`group inline-flex items-center gap-2.5 select-none cursor-pointer ${className}`}
    >
      {/* Interactive RankPe emblem: upward rank arrow + gold checkmark + topper crown */}
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl shadow-[0_6px_18px_rgba(37,99,235,0.38)] ring-2 ring-blue-500/25 transition-all duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3 group-hover:shadow-[0_10px_26px_rgba(37,99,235,0.55)] group-hover:ring-amber-400/60 active:scale-95 ${s.icon}`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full rounded-2xl"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`rpBg-${uid}`}
              x1="4"
              y1="4"
              x2="60"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="52%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient
              id={`rpGold-${uid}`}
              x1="22"
              y1="10"
              x2="52"
              y2="52"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
          </defs>

          {/* Rounded Emblem Base */}
          <rect width="64" height="64" rx="16" fill={`url(#rpBg-${uid})`} />

          {/* Subtle Inner Highlight Frame */}
          <rect
            x="2.5"
            y="2.5"
            width="59"
            height="59"
            rx="14"
            stroke="white"
            strokeOpacity="0.18"
            strokeWidth="1.2"
          />

          {/* Topper Crown */}
          <path
            d="M34 21L36.5 14L41.5 18L44.5 11.5L47.5 18L52.5 14L50 21H34Z"
            fill={`url(#rpGold-${uid})`}
            className="transition-transform duration-300 ease-out origin-center group-hover:-translate-y-0.5"
          />

          {/* Rising Rank Arrow */}
          <path
            d="M13 48L24.5 34.5L32.5 40.5L46.5 26"
            stroke="white"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M37.5 25.5H47.5V35.5"
            stroke="white"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Gold Checkmark Accent */}
          <path
            d="M27.5 46L33 51.5L48.5 36"
            stroke={`url(#rpGold-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Animated Spark */}
          <circle
            cx="15"
            cy="16"
            r="2.6"
            fill="#FEF08A"
            className="animate-pulse"
          />
        </svg>
      </span>

      <div className="leading-tight">
        <div className="flex items-center gap-2">
          <span
            className={`font-extrabold tracking-tight transition-transform duration-200 group-hover:translate-x-0.5 ${s.text}`}
          >
            <span className={firstWordClass}>Rank</span>
            <span className={secondWordClass}>Pe</span>
          </span>
          {badge && (
            <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className={`mt-0.5 font-medium ${s.sub} ${subtitleClass}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export default BrandLogo;
