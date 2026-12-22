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
    ? "bg-gradient-to-r from-sky-300 via-indigo-200 to-amber-300 bg-clip-text text-transparent"
    : "bg-gradient-to-r from-indigo-600 via-violet-600 to-amber-500 bg-clip-text text-transparent dark:from-sky-300 dark:via-indigo-300 dark:to-amber-300";
  const subtitleClass = isDark
    ? "text-slate-300"
    : "text-slate-500 dark:text-slate-400";

  return (
    <div
      className={`group inline-flex items-center gap-2.5 select-none cursor-pointer ${className}`}
    >
      {/* Interactive AbhyasVeda emblem: open Veda book + rising practice spark */}
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-2xl shadow-[0_6px_18px_rgba(79,70,229,0.35)] ring-2 ring-indigo-500/20 transition-all duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3 group-hover:shadow-[0_10px_26px_rgba(99,102,241,0.55)] group-hover:ring-amber-400/50 active:scale-95 ${s.icon}`}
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
              id={`avBg-${uid}`}
              x1="4"
              y1="4"
              x2="60"
              y2="60"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="52%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
            <radialGradient id={`avSun-${uid}`} cx="78%" cy="20%" r="52%">
              <stop offset="0%" stopColor="#FDE047" stopOpacity="0.92" />
              <stop offset="48%" stopColor="#FB923C" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
            </radialGradient>
            <linearGradient
              id={`avGold-${uid}`}
              x1="32"
              y1="10"
              x2="32"
              y2="48"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="60%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>

          {/* Rounded Emblem Base */}
          <rect width="64" height="64" rx="16" fill={`url(#avBg-${uid})`} />
          <rect width="64" height="64" rx="16" fill={`url(#avSun-${uid})`} />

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

          {/* Open Veda Book Left Page */}
          <path
            d="M12.5 27.5C12.5 26.2 13.5 25.2 14.8 25.3C20.2 25.7 25.4 27.6 29.8 30.8V48.5C25.5 45.8 20.2 44.5 14.7 44.3C13.4 44.2 12.5 43.2 12.5 41.9V27.5Z"
            fill="white"
            fillOpacity="0.16"
            stroke="white"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Open Veda Book Right Page */}
          <path
            d="M51.5 27.5C51.5 26.2 50.5 25.2 49.2 25.3C43.8 25.7 38.6 27.6 34.2 30.8V48.5C38.5 45.8 43.8 44.5 49.3 44.3C50.6 44.2 51.5 43.2 51.5 41.9V27.5Z"
            fill="white"
            fillOpacity="0.16"
            stroke="white"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />

          {/* Rising Practice Arrow / A-Apex Emblem */}
          <path
            d="M32 12.5L41.5 28.5H35.6V39.5L32 36.2L28.4 39.5V28.5H22.5L32 12.5Z"
            fill={`url(#avGold-${uid})`}
            className="transition-transform duration-300 ease-out origin-center group-hover:-translate-y-0.5"
          />

          {/* Animated Knowledge Spark */}
          <circle
            cx="48.5"
            cy="15.5"
            r="3"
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
            <span className={firstWordClass}>Abhyas</span>
            <span className={secondWordClass}>Veda</span>
          </span>
          {badge && (
            <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">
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
