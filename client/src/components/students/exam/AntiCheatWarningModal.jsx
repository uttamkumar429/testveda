import { AlertTriangle, Maximize2, ShieldAlert } from "lucide-react";

const AntiCheatWarningModal = ({
  isOpen,
  warningCount = 0,
  maxWarnings = 3,
  isAutoSubmitting = false,
  onReturnToExam,
}) => {
  if (!isOpen) return null;

  const limitReached = warningCount >= maxWarnings || isAutoSubmitting;
  const remainingWarnings = Math.max(0, maxWarnings - warningCount);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="anti-cheat-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-red-200 bg-white shadow-2xl">
        {/* Top Banner */}
        <div className="flex items-center gap-3 bg-red-600 px-5 py-4 text-white">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
            {limitReached ? (
              <ShieldAlert size={22} />
            ) : (
              <AlertTriangle size={22} />
            )}
          </div>
          <div>
            <h2
              id="anti-cheat-modal-title"
              className="text-base font-bold sm:text-lg"
            >
              {limitReached
                ? "Exam Auto-Submitting"
                : `Exam Security Warning (${warningCount}/${maxWarnings})`}
            </h2>
            <p className="text-xs text-red-100">
              Tab switching or leaving the exam window is not permitted
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          {/* Warning Progress Pills */}
          <div className="mb-4 flex items-center gap-2">
            {Array.from({ length: maxWarnings }).map((_, idx) => {
              const active = idx < warningCount;
              return (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-full transition-colors ${
                    active ? "bg-red-500" : "bg-slate-200"
                  }`}
                />
              );
            })}
          </div>

          {limitReached ? (
            <div className="space-y-3">
              <p className="text-sm leading-6 text-slate-700">
                You have reached the maximum allowed warnings (
                <span className="font-bold text-red-600">
                  {maxWarnings}/{maxWarnings}
                </span>
                ). Your exam is being submitted automatically with all saved
                answers.
              </p>
              <div className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                Submitting your exam...
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-6 text-slate-700">
                We detected that you switched tabs, minimized the browser, or
                left the exam window. Please stay on this screen until you
                finish your test.
              </p>

              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 sm:text-sm">
                {remainingWarnings === 1 ? (
                  <span>
                    <strong className="font-semibold">Final Warning:</strong>{" "}
                    One more violation will automatically submit your exam.
                  </span>
                ) : (
                  <span>
                    You have{" "}
                    <strong className="font-semibold">
                      {remainingWarnings} warning(s)
                    </strong>{" "}
                    remaining before your exam is automatically submitted.
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onReturnToExam}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <Maximize2 size={16} />
                Return to Exam
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AntiCheatWarningModal;
