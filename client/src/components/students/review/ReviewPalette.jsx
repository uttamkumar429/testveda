import { useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";

import {
  selectCurrentQuestionIndex,
  selectQuestions,
  selectReview,
} from "../../../redux/studentReview/reviewSelectors";

import { setCurrentQuestion } from "../../../redux/studentReview/reviewSlice";

const STATUS_COLORS = {
  CORRECT: "bg-green-600 text-white border-green-600",
  WRONG: "bg-red-600 text-white border-red-600",
  SKIPPED: "bg-slate-200 text-slate-700 border-slate-300",
};

const FILTER_STYLES = {
  ALL: {
    active: "bg-blue-600 text-white border-blue-600",
    idle: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50",
  },
  WRONG: {
    active: "bg-red-600 text-white border-red-600",
    idle: "bg-white text-red-700 border-red-200 hover:bg-red-50",
  },
  SKIPPED: {
    active: "bg-slate-600 text-white border-slate-600",
    idle: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50",
  },
  CORRECT: {
    active: "bg-green-600 text-white border-green-600",
    idle: "bg-white text-green-700 border-green-200 hover:bg-green-50",
  },
};

const getQuestionStatus = (question) => {
  if (!question.selectedAnswer) {
    return "SKIPPED";
  }

  return question.isCorrect ? "CORRECT" : "WRONG";
};

function ReviewPalette({ onSelectQuestion }) {
  const dispatch = useDispatch();

  const questions = useSelector(selectQuestions);
  const review = useSelector(selectReview);
  const currentQuestionIndex = useSelector(selectCurrentQuestionIndex);

  const [activeFilter, setActiveFilter] = useState("ALL");

  const { counts, filteredItems } = useMemo(() => {
    const nextCounts = {
      ALL: questions.length,
      CORRECT: 0,
      WRONG: 0,
      SKIPPED: 0,
    };

    const items = questions.map((question, index) => {
      const status = getQuestionStatus(question);
      nextCounts[status] += 1;
      return { question, index, status };
    });

    const visible =
      activeFilter === "ALL"
        ? items
        : items.filter((item) => item.status === activeFilter);

    return {
      counts: nextCounts,
      filteredItems: visible,
    };
  }, [questions, activeFilter]);

  const filters = [
    { key: "ALL", label: "All" },
    { key: "WRONG", label: "Wrong" },
    { key: "SKIPPED", label: "Skipped" },
    { key: "CORRECT", label: "Correct" },
  ];

  const handleSelectQuestion = (index) => {
    dispatch(setCurrentQuestion(index));

    const attemptId = review?.attemptId;
    if (attemptId) {
      localStorage.setItem(
        `reviewQuestionIndex_${attemptId}`,
        String(index)
      );
    }

    if (typeof onSelectQuestion === "function") {
      onSelectQuestion(index);
    }
  };

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-slate-800 sm:text-lg">
          Question Palette
        </h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
          {filteredItems.length} / {questions.length}
        </span>
      </div>

      {/* Filter Pills */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {filters.map((filter) => {
          const isActive = activeFilter === filter.key;
          const style = FILTER_STYLES[filter.key];

          return (
            <button
              key={filter.key}
              type="button"
              onClick={() => setActiveFilter(filter.key)}
              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                isActive ? style.active : style.idle
              }`}
            >
              <span>{filter.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {counts[filter.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Question Grid */}
      {filteredItems.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-6 text-center text-xs font-medium text-slate-500">
          No {activeFilter.toLowerCase()} questions found.
        </div>
      ) : (
        <div className="mt-4 max-h-[360px] overflow-y-auto pr-1">
          <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6 lg:grid-cols-5">
            {filteredItems.map(({ question, index, status }) => (
              <button
                key={question.questionId || index}
                type="button"
                aria-label={`Question ${index + 1}`}
                onClick={() => handleSelectQuestion(index)}
                className={`
                  flex h-10 w-full items-center justify-center
                  rounded-lg border text-sm font-semibold
                  transition-all duration-150
                  ${STATUS_COLORS[status]}
                  ${
                    currentQuestionIndex === index
                      ? "ring-2 ring-blue-500 ring-offset-2 scale-[1.03]"
                      : "hover:opacity-90"
                  }
                `}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-slate-100 pt-4">
        <Legend color="bg-green-600" text={`Correct (${counts.CORRECT})`} />
        <Legend color="bg-red-600" text={`Wrong (${counts.WRONG})`} />
        <Legend color="bg-slate-300" text={`Skipped (${counts.SKIPPED})`} />
      </div>
    </aside>
  );
}

function Legend({ color, text }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-3 w-3 rounded ${color}`} />
      <span className="text-xs font-medium text-slate-600">{text}</span>
    </div>
  );
}

Legend.propTypes = {
  color: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
};

ReviewPalette.propTypes = {
  onSelectQuestion: PropTypes.func,
};

export default ReviewPalette;
