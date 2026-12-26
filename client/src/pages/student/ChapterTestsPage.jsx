import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import studentHubService from "../../services/studentHubService";
import {
  BSEB_STREAM_OPTIONS,
  getSavedBsebStream,
  isClass12Board,
  matchesBsebStream,
  saveBsebStream,
} from "../../utils/bsebStream";

const formatDuration = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

function ChapterTestsPage() {
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [preferredExam, setPreferredExam] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedStream, setSelectedStream] = useState(() => getSavedBsebStream());
  const [search, setSearch] = useState("");
  const [questionLimit, setQuestionLimit] = useState(25);
  const [language, setLanguage] = useState("english");

  // Practice Arena state
  const [mode, setMode] = useState("browse"); // browse | practice | result
  const [activeChapter, setActiveChapter] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [bookmarkedSet, setBookmarkedSet] = useState(new Set());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await studentHubService.getChapters();
        if (active) {
          setPreferredExam(res.preferredExam || "");
          setSubjects(res.subjects || []);
          setChapters(res.chapters || []);
        }
      } catch {
        toast.error("Failed to load chapter tests.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  // Stopwatch while practicing
  useEffect(() => {
    if (mode !== "practice") return undefined;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [mode]);

  const showStreamFilter = isClass12Board(preferredExam);

  const handleStreamChange = (val) => {
    setSelectedStream(val);
    setSelectedSubject("All");
    saveBsebStream(val);
  };

  const streamSubjects = useMemo(() => {
    if (!showStreamFilter || selectedStream === "All") return subjects;
    return subjects.filter((subj) => matchesBsebStream(selectedStream, subj));
  }, [subjects, showStreamFilter, selectedStream]);

  const filteredChapters = useMemo(() => {
    return chapters.filter((item) => {
      if (showStreamFilter && !matchesBsebStream(selectedStream, item.subject, item.chapter)) {
        return false;
      }
      const matchSubject =
        selectedSubject === "All" || item.subject === selectedSubject;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.chapter.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      return matchSubject && matchSearch;
    });
  }, [chapters, selectedSubject, search, showStreamFilter, selectedStream]);

  const handleStartPractice = async (chapterItem) => {
    try {
      setStarting(true);
      const data = await studentHubService.getChapterQuestions({
        subject: chapterItem.subject,
        chapter: chapterItem.chapter,
        limit: questionLimit,
      });

      if (!data.questions?.length) {
        toast.info("No questions available for this chapter yet.");
        return;
      }

      setActiveChapter(chapterItem);
      setQuestions(data.questions);
      setBookmarkedSet(new Set(data.bookmarkedIds || []));
      setAnswers({});
      setCurrentIdx(0);
      setElapsedSec(0);
      setMode("practice");
    } catch {
      toast.error("Could not load chapter practice questions.");
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = (questionId, optKey) => {
    if (answers[questionId]) return; // lock once answered for instant feedback
    setAnswers((prev) => ({ ...prev, [questionId]: optKey }));
  };

  const handleToggleBookmark = async (questionId) => {
    try {
      const res = await studentHubService.toggleBookmark(questionId);
      setBookmarkedSet((prev) => {
        const next = new Set(prev);
        if (res?.bookmarked) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
      toast.success(
        res?.bookmarked
          ? "Question saved for revision."
          : "Removed from saved questions."
      );
    } catch {
      toast.error("Could not update bookmark.");
    }
  };

  // =====================================
  // RESULT VIEW
  // =====================================
  if (mode === "result") {
    let correct = 0;
    let wrong = 0;
    questions.forEach((q) => {
      const chosen = answers[q._id];
      if (!chosen) return;
      if (chosen === q.correctAnswer) correct++;
      else wrong++;
    });
    const skipped = questions.length - correct - wrong;
    const accuracy =
      questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-center text-white sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Trophy size={30} />
            </div>
            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              Chapter Practice Completed!
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              {activeChapter?.subject} • {activeChapter?.chapter}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-xs font-medium text-emerald-700">Correct</p>
              <p className="mt-1 text-2xl font-bold text-emerald-900">{correct}</p>
            </div>
            <div className="rounded-xl bg-red-50 p-4 text-center">
              <p className="text-xs font-medium text-red-700">Wrong</p>
              <p className="mt-1 text-2xl font-bold text-red-900">{wrong}</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-4 text-center">
              <p className="text-xs font-medium text-blue-700">Accuracy</p>
              <p className="mt-1 text-2xl font-bold text-blue-900">{accuracy}%</p>
            </div>
            <div className="rounded-xl bg-slate-100 p-4 text-center">
              <p className="text-xs font-medium text-slate-600">Time</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatDuration(elapsedSec)}
              </p>
            </div>
          </div>

          {skipped > 0 && (
            <p className="px-6 pb-2 text-center text-xs text-slate-500">
              Skipped Questions: {skipped}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 border-t border-slate-100 bg-slate-50 p-5">
            <button
              type="button"
              onClick={() => handleStartPractice(activeChapter)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <RotateCcw size={16} />
              Practice Again
            </button>
            <button
              type="button"
              onClick={() => setMode("browse")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <ArrowLeft size={16} />
              Back to Chapters
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =====================================
  // PRACTICE ARENA VIEW
  // =====================================
  if (mode === "practice" && questions[currentIdx]) {
    const q = questions[currentIdx];
    const chosen = answers[q._id];
    const isBookmarked = bookmarkedSet.has(q._id);
    const isHindi = language === "hindi";

    const questionText = isHindi && q.questionHindi ? q.questionHindi : q.question;
    const explanationText =
      isHindi && q.explanationHindi ? q.explanationHindi : q.explanation;

    const options = [
      { key: "A", text: isHindi && q.optionAHindi ? q.optionAHindi : q.optionA },
      { key: "B", text: isHindi && q.optionBHindi ? q.optionBHindi : q.optionB },
      { key: "C", text: isHindi && q.optionCHindi ? q.optionCHindi : q.optionC },
      { key: "D", text: isHindi && q.optionDHindi ? q.optionDHindi : q.optionD },
    ];

    const progressPct = Math.round(((currentIdx + 1) / questions.length) * 100);

    return (
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode("browse")}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                {activeChapter?.chapter}
              </h2>
              <p className="text-xs text-slate-500">
                {activeChapter?.subject} • Question {currentIdx + 1} of{" "}
                {questions.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <Clock size={14} />
              {formatDuration(elapsedSec)}
            </span>

            <button
              type="button"
              onClick={() =>
                setLanguage((prev) => (prev === "english" ? "hindi" : "english"))
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Globe size={14} />
              {isHindi ? "हिंदी" : "English"}
            </button>

            <button
              type="button"
              onClick={() => handleToggleBookmark(q._id)}
              title={isBookmarked ? "Remove bookmark" : "Save question"}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                isBookmarked
                  ? "bg-amber-100 text-amber-800"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Bookmark size={14} fill={isBookmarked ? "currentColor" : "none"} />
              <span className="hidden sm:inline">
                {isBookmarked ? "Saved" : "Save"}
              </span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Question Card */}
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Q{currentIdx + 1}
            </span>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {q.difficulty}
            </span>
          </div>

          <h3 className="text-base font-semibold leading-7 text-slate-900 sm:text-lg">
            {questionText}
          </h3>

          <div className="mt-6 space-y-3">
            {options.map((opt) => {
              const isSelected = chosen === opt.key;
              const isCorrectOpt = opt.key === q.correctAnswer;

              let cardClass =
                "border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40";
              if (chosen) {
                if (isCorrectOpt) {
                  cardClass =
                    "border-emerald-500 bg-emerald-50 text-emerald-950";
                } else if (isSelected && !isCorrectOpt) {
                  cardClass = "border-red-500 bg-red-50 text-red-950";
                } else {
                  cardClass = "border-slate-200 bg-slate-50/60 opacity-75";
                }
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={Boolean(chosen)}
                  onClick={() => handleSelectOption(q._id, opt.key)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border-2 p-4 text-left transition ${cardClass}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700">
                      {opt.key}
                    </span>
                    <span className="text-sm font-medium sm:text-base">
                      {opt.text}
                    </span>
                  </div>

                  {chosen && isCorrectOpt && (
                    <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
                  )}
                  {chosen && isSelected && !isCorrectOpt && (
                    <XCircle size={20} className="shrink-0 text-red-600" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Explanation */}
          {chosen && explanationText && (
            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-slate-800">
              <p className="font-semibold text-blue-800">Explanation:</p>
              <p className="mt-1 leading-6">{explanationText}</p>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft size={16} />
              Previous
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Next Question
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode("result")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                Finish Practice
                <Trophy size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =====================================
  // BROWSE CHAPTERS VIEW
  // =====================================
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles size={13} />
              Instant Topic-Wise Practice
            </span>
            <h1 className="mt-2.5 text-2xl font-bold sm:text-3xl">
              Chapter Tests
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              Pick any chapter for quick bilingual practice with instant
              answers &amp; explanations.
            </p>
            {preferredExam && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/25">
                  Your Exam Preference: {preferredExam}
                </div>
                {showStreamFilter && (
                  <select
                    value={selectedStream}
                    onChange={(e) => handleStreamChange(e.target.value)}
                    aria-label="Select 12th Board Stream"
                    className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-amber-300"
                  >
                    {BSEB_STREAM_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Quick Config Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={questionLimit}
              onChange={(e) => setQuestionLimit(Number(e.target.value))}
              className="rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/25 focus:outline-none sm:text-sm"
            >
              <option value={5} className="text-slate-900">5 Questions</option>
              <option value={10} className="text-slate-900">10 Questions</option>
              <option value={15} className="text-slate-900">15 Questions</option>
              <option value={20} className="text-slate-900">20 Questions</option>
              <option value={25} className="text-slate-900">25 Questions</option>
              <option value={30} className="text-slate-900">30 Questions</option>
              <option value={40} className="text-slate-900">40 Questions</option>
              <option value={50} className="text-slate-900">50 Questions</option>
            </select>

            <button
              type="button"
              onClick={() =>
                setLanguage((prev) => (prev === "english" ? "hindi" : "english"))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 shadow-xs transition hover:bg-blue-50 sm:text-sm"
            >
              <Globe size={15} />
              {language === "hindi" ? "हिंदी Mode" : "English Mode"}
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["All", ...streamSubjects].map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                selectedSubject === subj
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapter..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Chapters Grid */}
      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : filteredChapters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Layers size={36} className="mx-auto text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-700">
            No Chapters Found
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Try changing the subject filter or ask your admin to add questions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredChapters.map((item) => (
            <div
              key={`${item.subject}-${item.chapter}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {item.subject}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {item.totalQuestions} Qs
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  {item.chapter}
                </h3>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium">
                  {item.easyCount > 0 && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                      Easy: {item.easyCount}
                    </span>
                  )}
                  {item.mediumCount > 0 && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-700">
                      Medium: {item.mediumCount}
                    </span>
                  )}
                  {item.hardCount > 0 && (
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-red-700">
                      Hard: {item.hardCount}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={starting}
                onClick={() => handleStartPractice(item)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                <Play size={15} />
                Start Practice
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ChapterTestsPage;
