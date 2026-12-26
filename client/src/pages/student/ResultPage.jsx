import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import { fetchResult } from "../../redux/studentResult/resultThunk";

import ResultSummary from "../../components/students/result/ResultSummary";
import StatisticsCards from "../../components/students/result/StatisticsCards";
import ResultActions from "../../components/students/result/ResultActions";
import LossRadarSection from "../../components/students/result/LossRadarSection";

function ResultPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { attemptId } = useParams();

  const { result, loading, error } = useSelector(
    (state) => state.studentResult
  );

  useEffect(() => {
    if (!attemptId) {
      navigate("/student/dashboard", { replace: true });
      return;
    }

    dispatch(fetchResult(attemptId));
  }, [dispatch, attemptId, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-4 text-sm font-medium text-slate-600 dark:text-slate-300">
        Loading Result...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-3 sm:p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-5 text-center shadow-sm sm:p-8 dark:border-red-900/50 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-red-600 sm:text-2xl">
            Failed to Load Result
          </h2>
          <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">
            {error}
          </p>
          <button
            type="button"
            onClick={() => dispatch(fetchResult(attemptId))}
            className="mt-5 w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-3 sm:p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-xl font-bold text-slate-800 sm:text-2xl dark:text-slate-100">
            Result Not Found
          </h2>
          <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400">
            The requested exam result could not be found.
          </p>
          <button
            type="button"
            onClick={() => navigate("/student/dashboard")}
            className="mt-5 w-full rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const {
    examTitle,
    subject,
    obtainedMarks,
    negativeMarksDeducted,
    totalMarks,
    percentage,
    correctAnswers,
    wrongAnswers,
    skippedAnswers,
    timeTaken,
    submittedAt,
    status,
    lossRadar,
  } = result;

  return (
    <div className="w-full px-0 py-1 sm:px-2 sm:py-3">
      <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6">
        <ResultSummary
          examTitle={examTitle}
          subject={subject}
          obtainedMarks={obtainedMarks}
          negativeMarksDeducted={negativeMarksDeducted}
          totalMarks={totalMarks}
          percentage={percentage}
          status={status}
        />

        <StatisticsCards
          correctAnswers={correctAnswers}
          wrongAnswers={wrongAnswers}
          skippedAnswers={skippedAnswers}
          negativeMarksDeducted={negativeMarksDeducted}
          timeTaken={timeTaken}
          submittedAt={submittedAt}
        />

        <ResultActions
          onBack={() => navigate("/student/dashboard")}
          onReview={() => navigate(`/student/result/${attemptId}/review`)}
          reviewEnabled={true}
        />

        <LossRadarSection
          lossRadar={lossRadar}
          obtainedMarks={obtainedMarks}
          totalMarks={totalMarks}
          onFullReview={() => navigate(`/student/result/${attemptId}/review`)}
          onOpenRevisionHub={() => navigate("/student/revision-hub")}
        />
      </div>
    </div>
  );
}

export default ResultPage;
