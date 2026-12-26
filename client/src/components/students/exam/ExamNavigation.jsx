import {
  ChevronLeft,
  ChevronRight,
  Bookmark,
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
  loading = false,
}) => {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center sm:justify-between sm:gap-3">
        {/* Previous */}
        <button
          type="button"
          onClick={onPrevious}
          disabled={isFirstQuestion || loading}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-slate-200 px-3 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-2.5"
        >
          <ChevronLeft size={18} />
          <span>Previous</span>
        </button>

        {/* Mark for Review */}
        <button
          type="button"
          onClick={() => {
            onToggleReview?.();
          }}
          disabled={loading}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-medium transition sm:px-5 sm:py-2.5 sm:text-sm ${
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

        {/* Next */}
        <button
          type="button"
          onClick={onNext}
          disabled={isLastQuestion || loading}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-2.5"
        >
          <span>Next</span>
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Progress */}
      <div className="mt-2.5 border-t border-slate-100 pt-2">
        <p className="text-center text-xs text-slate-500">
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
