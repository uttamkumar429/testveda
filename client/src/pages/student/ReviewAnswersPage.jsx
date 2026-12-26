import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronDown, ChevronUp, LayoutGrid } from "lucide-react";

import { fetchReview } from "../../redux/studentReview/reviewThunk";

import {
  selectReview,
  selectLoading,
  selectError,
  selectCurrentQuestionIndex,
} from "../../redux/studentReview/reviewSelectors";

import ReviewHeader from "../../components/students/review/ReviewHeader";
import ReviewPalette from "../../components/students/review/ReviewPalette";
import ReviewQuestionCard from "../../components/students/review/ReviewQuestionCard";
import ReviewNavigation from "../../components/students/review/ReviewNavigation";
import { setCurrentQuestion } from "../../redux/studentReview/reviewSlice";

function ReviewAnswersPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { attemptId } = useParams();

  const review = useSelector(selectReview);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const currentQuestionIndex = useSelector(selectCurrentQuestionIndex);

  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  useEffect(() => {
    if (!attemptId) {
      navigate("/student/results/history", {
        replace: true,
      });

      return;
    }

    const savedIndex = Number(
      localStorage.getItem(`reviewQuestionIndex_${attemptId}`)
    );

    if (Number.isInteger(savedIndex) && savedIndex >= 0) {
      dispatch(setCurrentQuestion(savedIndex));
    }

    dispatch(fetchReview(attemptId));
  }, [dispatch, attemptId, navigate]);

  useEffect(() => {
    if (!review || !attemptId) {
      return;
    }

    const savedIndex = Number(
      localStorage.getItem(`reviewQuestionIndex_${attemptId}`)
    );

    if (
      Number.isInteger(savedIndex) &&
      savedIndex >= 0 &&
      savedIndex < review.questions.length
    ) {
      dispatch(setCurrentQuestion(savedIndex));
    }
  }, [review, attemptId, dispatch]);

  const summary = useMemo(() => {
    const questions = review?.questions || [];
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    questions.forEach((question) => {
      if (!question.selectedAnswer) {
        skipped += 1;
      } else if (question.isCorrect) {
        correct += 1;
      } else {
        wrong += 1;
      }
    });

    return {
      total: questions.length,
      correct,
      wrong,
      skipped,
    };
  }, [review]);

  // Loading
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <h2 className="mt-5 text-xl font-semibold">Loading Review...</h2>
        </div>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="rounded-xl border border-red-200 bg-red-50 p-8">
          <h2 className="text-xl font-bold text-red-600">
            Failed to Load Review
          </h2>
          <p className="mt-3">{error}</p>
          <button
            onClick={() => dispatch(fetchReview(attemptId))}
            className="mt-5 rounded-lg bg-red-600 px-5 py-2 text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Empty
  if (!review) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Review Not Found
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <ReviewHeader review={review} />

        {/* Mobile Collapsible Question Map Bar */}
        <div className="mt-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePaletteOpen((prev) => !prev)}
            aria-expanded={mobilePaletteOpen}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:bg-slate-50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <LayoutGrid size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-800">
                  Question Map ({summary.total})
                </p>
                <p className="truncate text-xs text-slate-500">
                  Q{currentQuestionIndex + 1} •{" "}
                  <span className="font-semibold text-green-600">
                    {summary.correct}✓
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-red-600">
                    {summary.wrong}✗
                  </span>{" "}
                  •{" "}
                  <span className="font-semibold text-slate-600">
                    {summary.skipped} Skip
                  </span>
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
              {mobilePaletteOpen ? "Hide" : "Open"}
              {mobilePaletteOpen ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </span>
          </button>

          {mobilePaletteOpen && (
            <div className="mt-3">
              <ReviewPalette
                onSelectQuestion={() => setMobilePaletteOpen(false)}
              />
            </div>
          )}
        </div>

        {/* Main CBT Layout: Question FIRST (Left on Desktop, Top on Mobile) | Palette on RIGHT (Desktop) */}
        <div className="mt-4 grid gap-6 lg:mt-6 lg:grid-cols-4 lg:items-start">
          <div className="space-y-4 lg:col-span-3">
            <ReviewQuestionCard />

            <ReviewNavigation
              onBack={() => navigate("/student/results/history")}
            />
          </div>

          <div className="hidden lg:col-span-1 lg:block lg:sticky lg:top-6">
            <ReviewPalette />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewAnswersPage;
