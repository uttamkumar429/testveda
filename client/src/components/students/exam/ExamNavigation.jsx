import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Send,
} from "lucide-react";

const ExamNavigation = ({
  currentQuestionIndex,
  totalQuestions,
  isFirstQuestion,
  isLastQuestion,
  isMarkedForReview,
  onPrevious,
  onNext,
  onToggleReview,
  onSubmit,
  loading = false,
}) => {
  return (
    <div className="pb-safe sticky bottom-0 z-30 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur sm:p-4 lg:p-5">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:flex lg:items-center lg:justify-between">
        {/* Previous */}
        <button
          type="button"
          onClick={onPrevious}
          disabled={isFirstQuestion || loading}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-slate-200 px-3 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-3"
        >
          <ChevronLeft size={18} />
          <span>Previous</span>
        </button>

        {/* Next (shown right next to Previous on mobile, moved to right on desktop) */}
        <button
          type="button"
          onClick={onNext}
          disabled={isLastQuestion || loading}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-3 lg:order-3"
        >
          <span>Next</span>
          <ChevronRight size={18} />
        </button>

        {/* Mark for Review */}
        <button
          type="button"
          onClick={() => {
            onToggleReview?.();
          }}
          disabled={loading}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-medium transition sm:px-4 sm:py-3 sm:text-sm lg:order-2 ${
            isMarkedForReview
              ? "bg-purple-600 text-white hover:bg-purple-700"
              : "bg-purple-100 text-purple-700 hover:bg-purple-200"
          } ${loading ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <Bookmark size={16} className="shrink-0" />
          <span className="truncate">
            {isMarkedForReview ? "Marked" : "Review"}
          </span>
        </button>

        {/* Submit Exam */}
        <button
          type="button"
          onClick={onSubmit}
          disabled={loading}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2.5 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 sm:px-5 sm:py-3 sm:text-sm lg:order-2"
        >
          <Send size={16} className="shrink-0" />
          <span>Submit</span>
        </button>
      </div>

      {/* Progress */}
      <div className="mt-3 border-t border-slate-200 pt-2.5 sm:mt-4 sm:pt-3">
        <p className="text-center text-xs text-slate-500 sm:text-sm">
          Question{" "}
          <span className="font-semibold text-slate-700">
            {currentQuestionIndex + 1}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-700">
            {totalQuestions}
          </span>
        </p>
      </div>
    </div>
  );
};

export default ExamNavigation;