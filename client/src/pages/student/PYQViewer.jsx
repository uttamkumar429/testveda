import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Languages,
  List,
  PlayCircle,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";

import pyqService from "../../services/pyqService";

const OPTION_KEYS = ["A", "B", "C", "D"];

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function PYQViewer() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pyq, setPyq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Top-level tabs: "quiz" | "read" | "pdf"
  const [activeTab, setActiveTab] = useState("quiz");
  // Language: "hi" | "en" | "both"
  const [lang, setLang] = useState("hi");

  // Quiz state
  const [quizStyle, setQuizStyle] = useState("practice"); // "practice" (instant check) | "exam" (submit at end)
  const [quizLayout, setQuizLayout] = useState("single"); // "single" | "list"
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [qIndex]: "A"|"B"|"C"|"D" }
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [showPalette, setShowPalette] = useState(false);

  // Reading mode state
  const [showReadAnswers, setShowReadAnswers] = useState(true);

  useEffect(() => {
    setLoading(true);
    setError("");
    pyqService
      .getPYQ(id)
      .then((response) => {
        const data = response.data;
        setPyq(data);
        const qs = Array.isArray(data?.questions) ? data.questions : [];
        if (qs.length === 0) {
          setActiveTab("pdf");
        } else {
          setActiveTab("quiz");
          setTimerRunning(true);
          const hasHindi = qs.some((q) => q.questionHindi?.trim());
          if (!hasHindi) {
            setLang("en");
          } else if (/bihar|class 10|class 12|board/i.test(data?.examName || "")) {
            setLang("hi");
          } else {
            setLang("both");
          }
        }
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Unable to open PYQ.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  // Quiz timer
  useEffect(() => {
    if (activeTab !== "quiz" || !timerRunning || submitted) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTab, timerRunning, submitted]);

  const questions = useMemo(
    () => (Array.isArray(pyq?.questions) ? pyq.questions : []),
    [pyq]
  );

  const hasHindiContent = useMemo(
    () => questions.some((q) => q.questionHindi?.trim()),
    [questions]
  );

  // Compute live stats
  const stats = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    let wrong = 0;
    let score = 0;
    let totalMarks = 0;

    questions.forEach((q, idx) => {
      const marks = Number(q.marks ?? 1);
      const neg = Number(q.negativeMarks ?? 0);
      totalMarks += marks;
      const picked = selectedAnswers[idx];
      if (picked) {
        attempted += 1;
        if (picked === q.correctAnswer) {
          correct += 1;
          score += marks;
        } else {
          wrong += 1;
          score -= neg;
        }
      }
    });

    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const percentage =
      totalMarks > 0 ? Math.max(0, Math.round((score / totalMarks) * 100)) : 0;

    return {
      total: questions.length,
      attempted,
      unanswered: questions.length - attempted,
      correct,
      wrong,
      score: Number(score.toFixed(2)),
      totalMarks,
      accuracy,
      percentage,
    };
  }, [questions, selectedAnswers]);

  const handleSelectOption = (qIndex, optKey) => {
    if (submitted) return;
    // In practice mode, lock once answered so user sees immediate feedback
    if (quizStyle === "practice" && selectedAnswers[qIndex]) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIndex]: optKey }));
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setCurrentIdx(0);
    setElapsedSec(0);
    setTimerRunning(true);
  };

  const handleSwitchQuizStyle = (newStyle) => {
    if (newStyle === quizStyle) return;
    setQuizStyle(newStyle);
    setSelectedAnswers({});
    setSubmitted(false);
    setCurrentIdx(0);
    setElapsedSec(0);
    setTimerRunning(true);
  };

  const handleSubmitQuiz = () => {
    setSubmitted(true);
    setTimerRunning(false);
  };

  const getOptionText = (q, key) => {
    const en = q[`option${key}`] || "";
    const hi = q[`option${key}Hindi`] || "";
    if (lang === "hi") return { primary: hi || en, secondary: "" };
    if (lang === "en") return { primary: en, secondary: "" };
    return { primary: en, secondary: hi && hi !== en ? hi : "" };
  };

  const getQuestionText = (q) => {
    const en = q.question || "";
    const hi = q.questionHindi || "";
    if (lang === "hi") return { primary: hi || en, secondary: "" };
    if (lang === "en") return { primary: en, secondary: "" };
    return { primary: en, secondary: hi && hi !== en ? hi : "" };
  };

  const getExplanationText = (q) => {
    const en = q.explanation || "";
    const hi = q.explanationHindi || "";
    if (lang === "hi") return hi || en;
    if (lang === "en") return en || hi;
    if (en && hi && en !== hi) return `${en}\n${hi}`;
    return en || hi;
  };

  const isQuestionRevealed = (qIndex) => {
    if (submitted) return true;
    return quizStyle === "practice" && Boolean(selectedAnswers[qIndex]);
  };

  const renderQuizCard = (q, idx) => {
    const qText = getQuestionText(q);
    const picked = selectedAnswers[idx];
    const revealed = isQuestionRevealed(idx);
    const isCorrect = picked && picked === q.correctAnswer;
    const explanation = getExplanationText(q);

    return (
      <div
        key={q._id || idx}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        {/* Question Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                Q{idx + 1} / {questions.length}
              </span>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                +{q.marks ?? 1} Mark
                {Number(q.negativeMarks || 0) > 0
                  ? ` • −${q.negativeMarks}`
                  : " • No Negative"}
              </span>
              {revealed && picked && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isCorrect
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {isCorrect ? (
                    <>
                      <CheckCircle2 size={13} /> Correct
                    </>
                  ) : (
                    <>
                      <XCircle size={13} /> Incorrect
                    </>
                  )}
                </span>
              )}
              {submitted && !picked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                  <HelpCircle size={13} /> Skipped
                </span>
              )}
            </div>

            <h3 className="text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
              {qText.primary}
            </h3>
            {qText.secondary && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                {qText.secondary}
              </p>
            )}
          </div>
        </div>

        {/* Clickable Options */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {OPTION_KEYS.map((key) => {
            const opt = getOptionText(q, key);
            const isSelected = picked === key;
            const isAnswer = q.correctAnswer === key;

            let cardStyle =
              "border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-800";
            let badgeStyle = "bg-slate-100 text-slate-700";

            if (revealed) {
              if (isAnswer) {
                cardStyle =
                  "border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500/30";
                badgeStyle = "bg-emerald-600 text-white";
              } else if (isSelected && !isAnswer) {
                cardStyle =
                  "border-red-400 bg-red-50 text-red-950 ring-1 ring-red-400/30";
                badgeStyle = "bg-red-600 text-white";
              } else {
                cardStyle = "border-slate-200 bg-slate-50/60 text-slate-500";
                badgeStyle = "bg-slate-200 text-slate-500";
              }
            } else if (isSelected) {
              cardStyle =
                "border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-500/25";
              badgeStyle = "bg-blue-600 text-white";
            }

            const disabled =
              submitted || (quizStyle === "practice" && Boolean(picked));

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectOption(idx, key)}
                className={`group flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all ${cardStyle} ${
                  disabled ? "cursor-default" : "cursor-pointer active:scale-[0.99]"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${badgeStyle}`}
                >
                  {key}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium leading-snug sm:text-[15px]">
                    {opt.primary}
                  </div>
                  {opt.secondary && (
                    <div className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                      {opt.secondary}
                    </div>
                  )}
                </div>
                {revealed && isAnswer && (
                  <CheckCircle2
                    size={18}
                    className="mt-0.5 shrink-0 text-emerald-600"
                  />
                )}
                {revealed && isSelected && !isAnswer && (
                  <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation Box */}
        {revealed && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-sm">
            <p className="font-bold text-emerald-800">
              Correct Answer: Option ({q.correctAnswer})
            </p>
            {explanation && (
              <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700">
                {explanation}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-[260px] items-center justify-center">
        <p className="text-sm font-medium text-slate-500">Loading PYQ...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
        {error}
      </div>
    );
  }

  if (!pyq) return null;

  const showScorecard =
    submitted ||
    (quizStyle === "practice" &&
      questions.length > 0 &&
      stats.attempted === questions.length);

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <button
          type="button"
          onClick={() => navigate("/student/pyq")}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={14} /> Back to PYQ Papers
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                {pyq.examName} • {pyq.year}
              </span>
              {pyq.subject && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {pyq.subject}
                </span>
              )}
              {questions.length > 0 && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  {questions.length} Objective MCQs
                </span>
              )}
            </div>

            <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
              {pyq.paperName}
            </h1>
            {pyq.description && (
              <p className="mt-1 text-sm text-slate-500">{pyq.description}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {pyq.pdfViewUrl && (
              <a
                target="_blank"
                rel="noreferrer"
                href={pyq.pdfViewUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <FileText size={16} />
                View PDF
              </a>
            )}
            {pyq.pdfDownloadUrl && (
              <a
                href={pyq.pdfDownloadUrl}
                download={`${(pyq.paperName || "PYQ_Paper").replace(/[^a-zA-Z0-9_-]+/g, "_")}.pdf`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Download size={16} />
                Download PDF
              </a>
            )}
          </div>
        </div>

        {/* Mode & Language Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
            {questions.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("quiz")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                    activeTab === "quiz"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <PlayCircle size={15} />
                  Quiz Mode
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("read")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                    activeTab === "read"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <BookOpen size={15} />
                  Read &amp; Revise
                </button>
              </>
            )}
            {pyq.pdfViewUrl && (
              <button
                type="button"
                onClick={() => setActiveTab("pdf")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                  activeTab === "pdf"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText size={15} />
                PDF Paper
              </button>
            )}
          </div>

          {questions.length > 0 && activeTab !== "pdf" && hasHindiContent && (
            <div className="flex items-center gap-1.5">
              <Languages size={15} className="text-slate-400" />
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                {[
                  { key: "hi", label: "हिंदी" },
                  { key: "en", label: "English" },
                  { key: "both", label: "Both" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setLang(opt.key)}
                    className={`rounded-md px-2.5 py-1 transition-colors ${
                      lang === opt.key
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== QUIZ MODE ==================== */}
      {activeTab === "quiz" && questions.length > 0 && (
        <div className="space-y-4">
          {/* Sticky Quiz Status & Controls Bar */}
          <div className="sticky top-2 z-20 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-sm backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Live Metrics */}
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                  <Clock size={14} className="text-blue-600" />
                  {formatTime(elapsedSec)}
                </span>
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                  Attempted: {stats.attempted}/{stats.total}
                </span>
                {(quizStyle === "practice" || submitted) && (
                  <>
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
                      Correct: {stats.correct}
                    </span>
                    <span className="rounded-lg bg-red-50 px-2.5 py-1 font-semibold text-red-700">
                      Wrong: {stats.wrong}
                    </span>
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700">
                      Score: {stats.score}/{stats.totalMarks}
                    </span>
                  </>
                )}
              </div>

              {/* Quiz Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => handleSwitchQuizStyle("practice")}
                    className={`rounded-md px-2.5 py-1 ${
                      quizStyle === "practice"
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Instant Check
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchQuizStyle("exam")}
                    className={`rounded-md px-2.5 py-1 ${
                      quizStyle === "exam"
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600"
                    }`}
                  >
                    Exam Mode
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setQuizLayout((prev) =>
                      prev === "single" ? "list" : "single"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <List size={14} />
                  {quizLayout === "single" ? "All Qs" : "One-by-One"}
                </button>

                {quizStyle === "exam" && !submitted && (
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Submit Quiz
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  title="Restart Quiz"
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{
                  width: `${
                    stats.total > 0 ? (stats.attempted / stats.total) * 100 : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* Scorecard Summary Banner */}
          {showScorecard && (
            <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-600 to-indigo-700 p-5 text-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                    <Trophy size={26} className="text-amber-300" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-100">
                      PYQ Quiz Completed
                    </p>
                    <h2 className="text-xl font-extrabold">
                      Score: {stats.score} / {stats.totalMarks} ({stats.percentage}%)
                    </h2>
                    <p className="text-xs text-blue-100">
                      Correct: {stats.correct} • Wrong: {stats.wrong} • Skipped:{" "}
                      {stats.unanswered} • Accuracy: {stats.accuracy}% • Time:{" "}
                      {formatTime(elapsedSec)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-blue-700 shadow-sm hover:bg-blue-50"
                >
                  <RotateCcw size={15} />
                  Retake Quiz
                </button>
              </div>
            </div>
          )}

          {/* Single-Question Navigator View */}
          {quizLayout === "single" ? (
            <div className="space-y-4">
              {renderQuizCard(questions[currentIdx], currentIdx)}

              {/* Bottom Prev / Palette / Next Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => setShowPalette((v) => !v)}
                  className="rounded-lg bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  Question Palette ({currentIdx + 1}/{questions.length})
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIdx((i) =>
                        Math.min(questions.length - 1, i + 1)
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                ) : !submitted ? (
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    Finish &amp; View Result
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleResetQuiz}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <RotateCcw size={15} />
                    Restart
                  </button>
                )}
              </div>

              {/* Collapsible Question Palette */}
              {showPalette && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Jump to Question
                  </p>
                  <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
                    {questions.map((q, idx) => {
                      const picked = selectedAnswers[idx];
                      const revealed = isQuestionRevealed(idx);
                      let btnCls =
                        "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100";
                      if (revealed && picked) {
                        btnCls =
                          picked === q.correctAnswer
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-red-500 bg-red-500 text-white";
                      } else if (picked) {
                        btnCls = "border-blue-600 bg-blue-600 text-white";
                      }
                      if (idx === currentIdx) {
                        btnCls += " ring-2 ring-blue-500 ring-offset-1";
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          className={`h-9 rounded-lg border text-xs font-bold transition-all ${btnCls}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* All Questions Scrollable Quiz View */
            <div className="space-y-4">
              {questions.map((q, idx) => renderQuizCard(q, idx))}
              {!submitted && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    Finish &amp; View Scorecard
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== READING MODE ==================== */}
      {activeTab === "read" && questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">
              Showing all {questions.length} Objective Questions
            </span>
            <button
              type="button"
              onClick={() => setShowReadAnswers((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {showReadAnswers ? <EyeOff size={14} /> : <Eye size={14} />}
              {showReadAnswers ? "Hide Answers" : "Show Answers"}
            </button>
          </div>

          {questions.map((q, index) => {
            const qText = getQuestionText(q);
            const explanation = getExplanationText(q);
            return (
              <div
                key={q._id || index}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="font-semibold text-slate-900">
                  Q{index + 1}. {qText.primary}
                </p>
                {qText.secondary && (
                  <p className="mt-1 text-sm text-slate-600">{qText.secondary}</p>
                )}

                <div className="mt-4 grid gap-2.5 md:grid-cols-2">
                  {OPTION_KEYS.map((key) => {
                    const opt = getOptionText(q, key);
                    const isAns = showReadAnswers && q.correctAnswer === key;
                    return (
                      <div
                        key={key}
                        className={`rounded-lg border px-3 py-2 text-sm ${
                          isAns
                            ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-900"
                            : "border-slate-100 bg-slate-50/70 text-slate-700"
                        }`}
                      >
                        <span className="font-bold">{key}.</span> {opt.primary}
                        {opt.secondary && (
                          <span className="block text-xs text-slate-500">
                            {opt.secondary}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {showReadAnswers && (
                  <div className="mt-4 rounded-xl bg-emerald-50/60 p-3 text-sm">
                    <p className="font-bold text-emerald-700">
                      Answer: {q.correctAnswer}
                    </p>
                    {explanation && (
                      <p className="mt-1 whitespace-pre-line text-slate-600">
                        {explanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== PDF VIEWER TAB ==================== */}
      {activeTab === "pdf" && pyq.pdfViewUrl && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b p-4 font-semibold text-slate-800">
            <span className="inline-flex items-center gap-2">
              <FileText size={18} className="text-blue-600" />
              Full Question Paper PDF
            </span>
            <a
              target="_blank"
              rel="noreferrer"
              href={pyq.pdfViewUrl}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Open in New Tab ↗
            </a>
          </div>

          <iframe
            title="PYQ PDF"
            src={pyq.pdfViewUrl}
            className="h-[65vh] min-h-[450px] w-full sm:h-[80vh]"
          />
        </div>
      )}
    </div>
  );
}

export default PYQViewer;
