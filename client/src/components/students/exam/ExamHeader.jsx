import { LayoutGrid } from "lucide-react";
import CountdownTimer from "./CountdownTimer";

const ExamHeader = ({
  title,
  subject,
  remainingTime,
  onTimeUp,
  answeredQuestions = 0,
  totalQuestions = 0,
  onOpenPalette,
}) => {
  return (
    <header className="sticky top-0 z-30 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur sm:p-4 lg:p-5">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Exam Title & Subject */}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold text-slate-800 sm:text-xl lg:text-2xl">
            {title}
          </h1>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:text-sm">
            <span className="truncate">Subject: {subject}</span>
            <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 lg:hidden">
              {answeredQuestions}/{totalQuestions} Answered
            </span>
          </div>
        </div>

        {/* Center: Desktop Progress */}
        <div className="hidden text-center lg:block">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Progress
          </p>

          <h2 className="text-xl font-bold text-blue-600">
            {answeredQuestions}/{totalQuestions}
          </h2>
        </div>

        {/* Right: Timer + Mobile Palette Toggle */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <CountdownTimer
            remainingTime={remainingTime}
            onTimeUp={onTimeUp}
          />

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