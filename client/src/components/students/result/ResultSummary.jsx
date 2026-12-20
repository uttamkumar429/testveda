import { Award, TrendingUp } from "lucide-react";

function ResultSummary({
  examTitle,
  subject,
  obtainedMarks,
  negativeMarksDeducted = 0,
  totalMarks,
  percentage,
  rank,
  totalParticipants,
  percentile,
  status,
}) {
  const isPassed = status?.toLowerCase() === "pass";
  const hasRankData =
    Number.isFinite(Number(rank)) && Number(rank) > 0;

  return (
    <section className="rounded-xl bg-white p-6 shadow sm:p-8">
      <div className="text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-gray-500">
          Exam Result
        </p>

        <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
          {examTitle}
        </h1>

        <p className="mt-2 text-base text-gray-600 sm:text-lg">
          {subject}
        </p>

        <div className="mt-8">
          <h2 className="text-5xl font-bold text-gray-900 sm:text-6xl">
            {obtainedMarks}/{totalMarks}
          </h2>

          <p className="mt-3 text-2xl font-semibold text-gray-700">
            {Number(percentage ?? 0).toFixed(2)}%
          </p>

          {/* Rank & Percentile Highlight */}
          {hasRankData && (
            <div className="mx-auto mt-6 grid max-w-xl grid-cols-1 gap-3 text-left sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <Award size={20} />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                    Your Rank
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-indigo-950">
                    #{rank}
                    {Number(totalParticipants) > 0 && (
                      <span className="ml-1 text-sm font-medium text-indigo-600">
                        / {totalParticipants}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                    Percentile
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-emerald-950">
                    {Number(percentile ?? 0).toFixed(2)}%ile
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Marks Breakdown */}
          <div className="mx-auto mt-3 grid max-w-xl grid-cols-1 gap-3 text-left sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Correct Marks</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {(
                  Number(obtainedMarks || 0) +
                  Number(negativeMarksDeducted || 0)
                ).toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl bg-red-50 p-4">
              <p className="text-sm text-red-600">Negative Marks Deducted</p>
              <p className="mt-1 text-xl font-bold text-red-700">
                -{Number(negativeMarksDeducted || 0).toFixed(2)}
              </p>
            </div>
          </div>

          <span
            className={`mt-5 inline-flex rounded-full px-5 py-2 text-sm font-semibold ${
              isPassed
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {isPassed ? "PASS" : "FAIL"}
          </span>
        </div>
      </div>
    </section>
  );
}

export default ResultSummary;
