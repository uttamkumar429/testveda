import { ArrowLeft, Eye } from "lucide-react";

function ResultActions({ onBack, onReview, reviewEnabled = false }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        {reviewEnabled && (
          <button
            type="button"
            onClick={onReview}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-600 px-5 py-3 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400 sm:w-auto dark:border-blue-400 dark:text-blue-400 dark:hover:bg-blue-950/40"
          >
            <Eye size={18} />
            <span>Review Answers</span>
          </button>
        )}

        <button
          type="button"
          onClick={onBack}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 sm:w-auto"
        >
          <ArrowLeft size={18} />
          <span>Back to Dashboard</span>
        </button>
      </div>
    </section>
  );
}

export default ResultActions;
