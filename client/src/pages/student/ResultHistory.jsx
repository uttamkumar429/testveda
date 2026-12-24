import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import { fetchResultHistory } from "../../redux/studentResult/resultThunk";

import ResultHistoryTable from "../../components/students/result/ResultHistoryTable";
import EmptyHistory from "../../components/students/result/EmptyHistory";

function ResultHistory() {
  const dispatch = useDispatch();

  const { resultHistory, loading, error } = useSelector(
    (state) => state.studentResult
  );

  useEffect(() => {
    dispatch(fetchResultHistory());
  }, [dispatch]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-4 text-sm font-medium text-slate-600 dark:text-slate-300">
        Loading Result History...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-4 text-center text-sm font-medium text-red-600">
        {error}
      </div>
    );
  }

  return (
    <div className="w-full px-0 py-1 sm:px-2 sm:py-3">
      <div className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-slate-100">
            Result History
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            Tap any attempt to view full score breakdown and answer review.
          </p>
        </div>

        {resultHistory.length === 0 ? (
          <EmptyHistory />
        ) : (
          <ResultHistoryTable results={resultHistory} />
        )}
      </div>
    </div>
  );
}

export default ResultHistory;
