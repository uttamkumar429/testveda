import {
  LayoutGrid,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ShieldCheck,
  Gauge,
} from "lucide-react";
import CountdownTimer from "./CountdownTimer";

const ExamHeader = ({
  title,
  subject,
  remainingTime,
  onTimeUp,
  answeredQuestions = 0,
  totalQuestions = 0,
  onOpenPalette,
  warningCount = 0,
  maxWarnings = 3,
  isFullscreen = false,
  onToggleFullscreen,
  paceInfo = null,
}) => {
  return (
    <header className="sticky top-0 z-30 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur sm:p-4 lg:p-5">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Exam Title & Subject */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold text-slate-800 sm:text-xl lg:text-2xl">
              {title}
            </h1>

            {/* Proctoring / Warning Badge */}
            {warningCount > 0 ? (
              <span
                title={`Tab-switch warnings: ${warningCount} of ${maxWarnings}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 ring-1 ring-red-200 sm:text-xs"
              >
                <ShieldAlert size={13} />
                <span>
                  {warningCount}/{maxWarnings}
                </span>
              </span>
            ) : (
              <span
                title="Anti-cheat protection active"
                className="hidden shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex"
              >
                <ShieldCheck size={13} />
                <span>Protected</span>
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:text-sm">
            <span className="truncate">Subject: {subject}</span>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 lg:hidden">
              {answeredQuestions}/{totalQuestions} Answered
            </span>
            {paceInfo && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold lg:hidden ${paceInfo.badgeClass}`}
              >
                <Gauge size={11} />
                {paceInfo.label}
              </span>
            )}
          </div>
        </div>

        {/* Center: Desktop Progress + Live Pace Coach */}
        <div className="hidden items-center gap-4 lg:flex">
          <div className="text-center">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Progress
            </p>
            <h2 className="text-xl font-bold text-blue-600">
              {answeredQuestions}/{totalQuestions}
            </h2>
          </div>

          {paceInfo && (
            <div
              title={paceInfo.tooltip}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${paceInfo.badgeClass}`}
            >
              <Gauge size={15} />
              <div className="text-left leading-tight">
                <p>{paceInfo.label}</p>
                <p className="text-[10px] opacity-80">{paceInfo.sublabel}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Timer + Fullscreen + Mobile Palette Toggle */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <CountdownTimer
            remainingTime={remainingTime}
            onTimeUp={onTimeUp}
          />

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="hidden h-10 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-2.5 text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}

          {onOpenPalette && (
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="Open question palette"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 lg:hidden"
            >
              <LayoutGrid size={16} />
              <span className="hidden sm:inline">Palette</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default ExamHeader;
