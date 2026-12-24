function ResultSummary({
  examTitle,
  subject,
  obtainedMarks,
  negativeMarksDeducted = 0,
  totalMarks,
  percentage,
  status,
}) {
  const isPassed = status?.toLowerCase() === "pass";
  const correctMarks = (
    Number(obtainedMarks || 0) + Number(negativeMarksDeducted || 0)
  ).toFixed(2);
  const negativeMarks = Number(negativeMarksDeducted || 0).toFixed(2);

  return (
    <section className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 sm:text-sm dark:text-slate-400">
          Exam Result
        </p>

        <h1 className="mt-1.5 break-words text-xl font-bold leading-snug text-slate-900 sm:mt-2 sm:text-3xl dark:text-slate-100">
          {examTitle}
        </h1>

        {subject && (
          <p className="mt-1 break-words text-sm text-slate-600 sm:text-base dark:text-slate-400">
            {subject}
          </p>
        )}

        <div className="mt-5 sm:mt-7">
          <h2 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl dark:text-white">
            {obtainedMarks}
            <span className="text-2xl font-semibold text-slate-400 sm:text-4xl">
              /{totalMarks}
            </span>
          </h2>

          <p className="mt-2 text-lg font-semibold text-slate-700 sm:text-2xl dark:text-slate-200">
            {Number(percentage ?? 0).toFixed(2)}%
          </p>

          <div className="mx-auto mt-5 grid max-w-xl grid-cols-2 gap-2.5 text-left sm:gap-3.5">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-800/70">
              <p className="text-[11px] font-medium text-slate-500 sm:text-sm dark:text-slate-400">
                Correct Marks
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                {correctMarks}
              </p>
            </div>

            <div className="rounded-xl border border-red-200/80 bg-red-50 p-3 sm:p-4 dark:border-red-900/50 dark:bg-red-950/40">
              <p className="text-[11px] font-medium text-red-600 sm:text-sm dark:text-red-300">
                Negative Deducted
              </p>
              <p className="mt-1 text-lg font-bold text-red-700 sm:text-xl dark:text-red-200">
                -{negativeMarks}
              </p>
            </div>
          </div>

          <span
            className={`mt-5 inline-flex rounded-full px-5 py-1.5 text-xs font-bold tracking-wide sm:text-sm ${
              isPassed
                ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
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
