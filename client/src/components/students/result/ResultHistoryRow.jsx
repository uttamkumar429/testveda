import { useNavigate } from "react-router-dom";

function ResultHistoryRow({ result }) {
  const navigate = useNavigate();

  const {
    attemptId,
    examTitle,
    subject,
    obtainedMarks,
    totalMarks,
    percentage,
    status,
    submittedAt,
  } = result;

  const formattedDate = submittedAt
    ? new Date(submittedAt).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "-";
  const isPassed = status?.toLowerCase() === "pass";

  return (
    <tr className="border-t border-slate-200 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60">
      <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">
        {examTitle}
      </td>
      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
        {subject}
      </td>
      <td className="px-6 py-4 text-center text-slate-700 dark:text-slate-300">
        {obtainedMarks} / {totalMarks}
      </td>
      <td className="px-6 py-4 text-center font-semibold text-slate-900 dark:text-slate-100">
        {Number(percentage ?? 0).toFixed(2)}%
      </td>
      <td className="px-6 py-4 text-center">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isPassed
              ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
              : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
          }`}
        >
          {status}
        </span>
      </td>
      <td className="px-6 py-4 text-center text-sm text-slate-600 dark:text-slate-400">
        {formattedDate}
      </td>
      <td className="px-6 py-4 text-center">
        <button
          type="button"
          onClick={() => navigate(`/student/result/${attemptId}`)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:scale-105 hover:bg-blue-700"
        >
          View Result
        </button>
      </td>
    </tr>
  );
}

export default ResultHistoryRow;
