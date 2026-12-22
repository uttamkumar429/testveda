import OptionList from "./OptionList";

const QuestionCard = ({
  question,
  questionNumber = 1,
  totalQuestions = 0,
  selectedAnswer,
  questionTime = 0,
  idealSecondsPerQuestion = 45,
  confidence = "SURE",
  onConfidenceChange,
  onOptionSelect,
}) => {
  if (!question) {
    return (
      <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <h2 className="text-lg font-semibold text-slate-700 sm:text-xl">
            No Question Available
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Unable to load the current question.
          </p>
        </div>
      </div>
    );
  }

  const formatQuestionTime = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
      2,
      "0"
    )}`;
  };

  const options = Array.isArray(question.options)
    ? question.options
        .map((option, index) => ({
          key:
            option?.value ??
            option?.key ??
            String.fromCharCode(65 + index),
          text:
            option?.text ??
            option?.label ??
            option?.optionText ??
            "",
          image:
            option?.image ??
            option?.optionImage ??
            null,
        }))
        .filter(
          (option) =>
            typeof option.text === "string" &&
            option.text.trim() !== ""
        )
    : [];

  return (
    <article
      aria-label={`Question ${questionNumber}`}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 sm:mb-6">
        <span className="rounded-md bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 sm:text-sm">
          Question {questionNumber} of {totalQuestions}
        </span>

        <div className="flex items-center gap-2 sm:gap-3">
          <span
            title={`Ideal pace: ~${Math.max(15, Math.round(idealSecondsPerQuestion))}s per question`}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold sm:px-3 sm:text-sm ${
              questionTime >= Math.max(75, Math.round(idealSecondsPerQuestion * 2))
                ? "bg-rose-100 text-rose-700 ring-1 ring-rose-300"
                : "bg-purple-100 text-purple-700"
            }`}
          >
            Time: {formatQuestionTime(questionTime)}
            {questionTime >= Math.max(75, Math.round(idealSecondsPerQuestion * 2)) && " ⚠️"}
          </span>

          <span className="rounded-lg bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700 sm:px-3 sm:text-sm">
            {question.marks} Marks
          </span>
        </div>
      </div>

      {/* Question */}
      <div className="mb-5 sm:mb-6">
        <p className="whitespace-pre-wrap text-base leading-7 text-slate-800 sm:text-lg sm:leading-8">
          {question.questionText}
        </p>
      </div>

      {/* Question Image */}
      {question.questionImage && (
        <div className="mb-5 sm:mb-6">
          <img
            src={question.questionImage}
            alt={`Question ${questionNumber}`}
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
            className="max-h-72 w-full rounded-lg border border-slate-200 object-contain sm:max-h-96"
          />
        </div>
      )}

      {/* Options */}
      {options.length > 0 ? (
        <OptionList
          options={options}
          selectedAnswer={selectedAnswer}
          onOptionSelect={onOptionSelect}
        />
      ) : (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          No options available for this question.
        </div>
      )}

      {/* Optional 1-Tap Confidence Tagging (Tukka Detector) */}
      {onConfidenceChange && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800">
              Confidence Tag
            </span>{" "}
            <span className="hidden sm:inline">
              (Optional — tracks your 50-50 Guessing ROI in Result)
            </span>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => onConfidenceChange("SURE")}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                confidence !== "GUESS"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              🟢 Sure
            </button>
            <button
              type="button"
              onClick={() => onConfidenceChange("GUESS")}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                confidence === "GUESS"
                  ? "bg-amber-500 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              🟡 50-50 Guess
            </button>
          </div>
        </div>
      )}
    </article>
  );
};

export default QuestionCard;