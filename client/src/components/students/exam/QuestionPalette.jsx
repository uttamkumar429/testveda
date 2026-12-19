import { X } from "lucide-react";

const STATUS_COLORS = Object.freeze({
  NOT_VISITED: "bg-slate-200 text-slate-700",
  VISITED: "bg-red-500 text-white",
  ANSWERED: "bg-green-600 text-white",
  REVIEW: "bg-purple-600 text-white",
  ANSWERED_REVIEW: "bg-orange-500 text-white",
});

const LEGEND = [
  { color: "bg-slate-200", label: "Not Visited" },
  { color: "bg-red-500", label: "Visited" },
  { color: "bg-green-600", label: "Answered" },
  { color: "bg-purple-600", label: "Marked for Review" },
  { color: "bg-orange-500", label: "Answered & Review" },
];

const QuestionPalette = ({
  questions = [],
  currentQuestionIndex = 0,
  visitedQuestions = {},
  selectedAnswers = {},
  reviewQuestions = {},
  onQuestionClick,
  onClose,
}) => {
  const getQuestionId = (question) => {
    return question?.questionId || question?._id || null;
  };

  const getQuestionStatus = (questionId) => {
    if (!questionId) return "NOT_VISITED";

    const visited = Array.isArray(visitedQuestions)
      ? visitedQuestions.includes(questionId.toString())
      : !!visitedQuestions?.[questionId];

    const answered = !!selectedAnswers?.[questionId];

    const review = Array.isArray(reviewQuestions)
      ? reviewQuestions.includes(questionId.toString())
      : !!reviewQuestions?.[questionId];

    if (review && answered) return "ANSWERED_REVIEW";
    if (review) return "REVIEW";
    if (answered) return "ANSWERED";
    if (visited) return "VISITED";
    return "NOT_VISITED";
  };

  if (!questions.length) {
    return (
      <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            Question Palette
          </h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close question palette"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <div className="mt-6 text-center text-slate-500">
          No Questions Available
        </div>
      </aside>
    );
  }

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {/* Heading */}
      <div className="mb-4 flex items-center justify-between sm:mb-5">
        <h2 className="text-lg font-semibold text-slate-800">
          Question Palette
        </h2>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close question palette"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Question Numbers */}
      <div className="grid grid-cols-5 gap-2.5 sm:gap-3">
        {questions.map((question, index) => {
          const questionId = getQuestionId(question);
          const status = getQuestionStatus(questionId);
          const isCurrent = currentQuestionIndex === index;

          return (
            <button
              key={questionId || `question-${index}`}
              type="button"
              title={`Question ${index + 1}`}
              aria-label={`Question ${index + 1}${isCurrent ? ", current question" : ""}`}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => {
                onQuestionClick?.(index);
                onClose?.();
              }}
              className={`flex h-11 w-full items-center justify-center rounded-lg text-sm font-semibold transition-all duration-200 hover:scale-105 hover:shadow-md ${
                STATUS_COLORS[status]
              } ${
                isCurrent ? "scale-105 ring-2 ring-blue-600 ring-offset-2" : ""
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 border-t border-slate-200 pt-4 sm:mt-8 sm:pt-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-700">
          Legend
        </h3>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          {LEGEND.map((item) => (
            <div key={item.label} className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`h-3.5 w-3.5 shrink-0 rounded ${item.color}`}
              />
              <span className="text-xs text-slate-600 sm:text-sm">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default QuestionPalette;