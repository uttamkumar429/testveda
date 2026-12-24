import { useNavigate } from "react-router-dom";
import ResultHistoryRow from "./ResultHistoryRow";

function ResultHistoryTable({ results = [] }) {
  const navigate = useNavigate();

  if (!results.length) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-700 sm:text-xl dark:text-slate-200">
          No Results Found
        </h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your completed examinations will appear here.
        </p>
      </section>
    );
  }

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "-";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Mobile Card List — zero horizontal scroll */}
      <div className="divide-y divide-slate-200 md:hidden dark:divide-slate-800">
        {results.map((result) => {
          const isPassed = result.status?.toLowerCase() === "pass";
          return (
            <div key={result.attemptId} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-bold text-slate-900 dark:text-slate-100">
                    {result.examTitle}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {result.subject}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isPassed
                      ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                      : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                  }`}
                >
                  {result.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs dark:bg-slate-800/70">
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Marks
                  </p>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-slate-100">
                    {result.obtainedMarks} / {result.totalMarks}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Score
                  </p>
                  <p className="mt-0.5 font-bold text-blue-700 dark:text-blue-300">
                    {Number(result.percentage ?? 0).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Date
                  </p>
                  <p className="mt-0.5 truncate font-medium text-slate-700 dark:text-slate-300">
                    {formatDate(result.submittedAt)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/student/result/${result.attemptId}`)}
                className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                View Result
              </button>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full border-collapse">
          <thead className="bg-slate-50 dark:bg-slate-800/70">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">
                Exam
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700 dark:text-slate-200">
                Subject
              </th>
              <th className="px-6 py-4 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                Marks
              </th>
              <th className="px-6 py-4 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                Percentage
              </th>
              <th className="px-6 py-4 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                Status
              </th>
              <th className="px-6 py-4 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                Submitted
              </th>
              <th className="px-6 py-4 text-center text-sm font-semibold text-slate-700 dark:text-slate-200">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((result) => (
              <ResultHistoryRow key={result.attemptId} result={result} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default ResultHistoryTable;
