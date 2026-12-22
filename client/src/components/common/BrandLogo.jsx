import { useId } from "react";

const SIZE_MAP = {
  sm: { icon: "h-9 w-9", text: "text-xl", sub: "text-[11px]" },
  sidebar: { icon: "h-11 w-11", text: "text-2xl", sub: "text-xs" },
  md: { icon: "h-11 w-11", text: "text-2xl", sub: "text-xs" },
  lg: { icon: "h-12 w-12", text: "text-3xl", sub: "text-sm" },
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
    ? "text-sky-300"
    : "text-blue-600 dark:text-blue-400";
  const subtitleClass = isDark
    ? "text-slate-300"
    : "text-slate-500 dark:text-slate-400";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Glowing circular gradient badge matching TestVeda emblem */}
      <span
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full shadow-[0_0_16px_rgba(37,99,235,0.42)] ring-2 ring-blue-500/20 ${s.icon}`}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`tvBg-${uid}`}
              x1="8"
              y1="8"
              x2="56"
              y2="56"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#7C3AED" />
            </linearGradient>
            <radialGradient id={`tvGlow-${uid}`} cx="78%" cy="22%" r="48%">
              <stop offset="0%" stopColor="#FB923C" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#F97316" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="31" fill={`url(#tvBg-${uid})`} />
          <circle cx="32" cy="32" r="31" fill={`url(#tvGlow-${uid})`} />
          <path
            d="M14 22.5C14 21.4 14.9 20.5 16 20.5C20.2 20.5 24.1 21.8 27.2 24.1V43.5C24.2 41.7 20.4 40.7 16 40.7C14.9 40.7 14 39.8 14 38.7V22.5Z"
            stroke="white"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M50 22.5C50 21.4 49.1 20.5 48 20.5C43.8 20.5 39.9 21.8 36.8 24.1V43.5C39.8 41.7 43.6 40.7 48 40.7C49.1 40.7 50 39.8 50 38.7V22.5Z"
            stroke="white"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M35.5 12L23.5 33.5H31.2L27.5 52L44.5 26.5H35.5V12Z"
            fill="white"
          />
        </svg>
      </span>

      <div className="leading-tight">
        <div className="flex items-center gap-2">
          <span
            className={`font-extrabold tracking-tight ${s.text}`}
          >
            <span className={firstWordClass}>Test</span>
            <span className={secondWordClass}>Veda</span>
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
