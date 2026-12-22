import { useEffect, useMemo, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  NotebookPen,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Search,
  Play,
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Flame,
  Bookmark,
  BookmarkCheck,
  Languages,
  Loader2,
  Trophy,
  AlertCircle,
} from "lucide-react";
import studentHubService from "../../services/studentHubService";

const OPTION_KEYS = ["A", "B", "C", "D"];

function getLocalizedText(item, field, lang) {
  if (lang === "hi") {
    const hiVal = item?.[`${field}Hindi`];
    if (hiVal && String(hiVal).trim()) return hiVal;
  }
  return item?.[field] || "";
}

function MistakeNotebookPage() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    activeCount: 0,
    masteredCount: 0,
    totalTracked: 0,
    clearedPercentage: 0,
    streakTarget: 2,
  });
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [items, setItems] = useState([]);
  const [savedItems, setSavedItems] = useState([]);

  const [tab, setTab] = useState("ACTIVE"); // ACTIVE | MASTERED | SAVED
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedChapter, setSelectedChapter] = useState("All");
  const [search, setSearch] = useState("");
  const [lang, setLang] = useState("en"); // en | hi
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  // Re-test / Practice Mode State
  const [practiceMode, setPracticeMode] = useState(false);
  const [practiceQueue, setPracticeQueue] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastFeedback, setLastFeedback] = useState(null);
  const [sessionStats, setSessionStats] = useState({
    answered: 0,
    correct: 0,
    masteredNow: 0,
  });
  const [sessionDone, setSessionDone] = useState(false);

  const loadMistakes = useCallback(async () => {
    try {
      setLoading(true);
      const [data, savedList] = await Promise.all([
        studentHubService.getMistakes({ status: "ALL" }),
        studentHubService.getBookmarks().catch(() => []),
      ]);
      setSavedItems(Array.isArray(savedList) ? savedList : []);
      setSummary(
        data.summary || {
          activeCount: 0,
          masteredCount: 0,
          totalTracked: 0,
          clearedPercentage: 0,
          streakTarget: 2,
        }
      );
      setSubjects(data.subjects || []);
      setChapters(data.chapters || []);
      setItems(data.items || []);
    } catch {
      toast.error("Could not load Mistake Notebook.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMistakes();
  }, [loadMistakes]);

  const availableChapters = useMemo(() => {
    if (selectedSubject === "All") return chapters;
    return chapters.filter((c) => c.subject === selectedSubject);
  }, [chapters, selectedSubject]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sourceList =
      tab === "SAVED"
        ? savedItems.map((s) => ({
            ...s,
            questionId: s.questionId || s._id,
            status: "SAVED",
            isBookmarked: true,
          }))
        : items;
    return sourceList.filter((item) => {
      if (tab !== "SAVED" && item.status !== tab) return false;
      if (selectedSubject !== "All" && item.subject !== selectedSubject) {
        return false;
      }
      if (selectedChapter !== "All" && item.chapter !== selectedChapter) {
        return false;
      }
      if (q) {
        const hay = `${item.subject} ${item.chapter} ${item.question} ${item.questionHindi || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, tab, selectedSubject, selectedChapter, search]);

  const startPractice = (queue) => {
    if (!queue || queue.length === 0) {
      toast.info("No mistakes to practice in this filter!");
      return;
    }
    setPracticeQueue(queue.slice(0, 25));
    setCurrentIdx(0);
    setSelectedOpt(null);
    setLastFeedback(null);
    setSessionStats({ answered: 0, correct: 0, masteredNow: 0 });
    setSessionDone(false);
    setPracticeMode(true);
  };

  const handlePracticeSelect = async (optKey) => {
    if (selectedOpt || submitting) return;
    const currentQ = practiceQueue[currentIdx];
    const isCorrect = optKey === currentQ.correctAnswer;

    setSelectedOpt(optKey);
    setSubmitting(true);

    try {
      const res = await studentHubService.submitMistakeReview({
        questionId: currentQ.questionId,
        selectedAnswer: optKey,
        isCorrect,
      });

      const masteredNow = Boolean(res?.masteredNow);
      setLastFeedback({
        isCorrect,
        correctStreak: res?.correctStreak ?? (isCorrect ? currentQ.correctStreak + 1 : 0),
        streakTarget: res?.streakTarget || summary.streakTarget || 2,
        masteredNow,
      });

      setSessionStats((prev) => ({
        answered: prev.answered + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        masteredNow: prev.masteredNow + (masteredNow ? 1 : 0),
      }));

      if (masteredNow) {
        toast.success("Mastered! Removed from active mistakes ✅");
      }
    } catch {
      toast.error("Could not save progress.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= practiceQueue.length) {
      setSessionDone(true);
      loadMistakes();
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedOpt(null);
      setLastFeedback(null);
    }
  };

  const exitPractice = () => {
    setPracticeMode(false);
    setSessionDone(false);
    loadMistakes();
  };

  const handleToggleStatus = async (questionId) => {
    try {
      const res = await studentHubService.toggleMistakeStatus(questionId);
      setItems((prev) =>
        prev.map((item) =>
          String(item.questionId) === String(questionId)
            ? {
                ...item,
                status: res.status,
                correctStreak: res.correctStreak,
              }
            : item
        )
      );
      toast.success(
        res.status === "MASTERED"
          ? "Marked as Mastered!"
          : "Moved back to Needs Revision."
      );
      loadMistakes();
    } catch {
      toast.error("Could not update status.");
    }
  };

  const handleToggleBookmark = async (questionId) => {
    try {
      const res = await studentHubService.toggleBookmark(questionId);
      const bookmarked = Boolean(res?.bookmarked);
      setItems((prev) =>
        prev.map((item) =>
          String(item.questionId) === String(questionId)
            ? { ...item, isBookmarked: bookmarked }
            : item
        )
      );
      if (!bookmarked) {
        setSavedItems((prev) =>
          prev.filter((s) => String(s._id || s.questionId) !== String(questionId))
        );
      }
      toast.success(res?.bookmarked ? "Saved for revision." : "Removed from saved.");
    } catch {
      toast.error("Could not update bookmark.");
    }
  };

  const toggleExpand = (qid) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      const key = String(qid);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // =====================================
  // PRACTICE SESSION COMPLETED VIEW
  // =====================================
  if (practiceMode && sessionDone) {
    const accuracy =
      sessionStats.answered > 0
        ? Math.round((sessionStats.correct / sessionStats.answered) * 100)
        : 0;
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Trophy size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Revision Complete!
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Every question answered right 2 times in a row moves to Mastered.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-blue-50 p-4 dark:bg-blue-950/40">
              <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {sessionStats.correct}/{sessionStats.answered}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Correct
              </div>
            </div>
            <div className="rounded-2xl bg-indigo-50 p-4 dark:bg-indigo-950/40">
              <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {accuracy}%
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Accuracy
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/40">
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {sessionStats.masteredNow}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Mastered Now
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={exitPractice}
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-md transition hover:bg-blue-700"
          >
            <ArrowLeft size={18} />
            Back to Mistake Notebook
          </button>
        </div>
      </div>
    );
  }

  // =====================================
  // INTERACTIVE RE-TEST PRACTICE VIEW
  // =====================================
  if (practiceMode && practiceQueue[currentIdx]) {
    const q = practiceQueue[currentIdx];
    const progressPct = ((currentIdx + 1) / practiceQueue.length) * 100;
    const explanationText = getLocalizedText(q, "explanation", lang);

    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={exitPractice}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft size={16} />
            Exit Practice
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Languages size={15} />
              {lang === "en" ? "हिंदी" : "English"}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                {q.subject}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {q.chapter}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>
                Q {currentIdx + 1} / {practiceQueue.length}
              </span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                Streak {lastFeedback ? lastFeedback.correctStreak : q.correctStreak}/{q.streakTarget || 2}
              </span>
            </div>
          </div>

          <h3 className="mb-6 text-lg font-semibold leading-relaxed text-slate-900 dark:text-white">
            {getLocalizedText(q, "question", lang)}
          </h3>

          <div className="space-y-3">
            {OPTION_KEYS.map((key) => {
              const optText = getLocalizedText(q, `option${key}`, lang);
              const isSelected = selectedOpt === key;
              const isAnswer = key === q.correctAnswer;

              let btnClass =
                "border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50/40 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100";
              if (selectedOpt) {
                if (isAnswer) {
                  btnClass =
                    "border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200";
                } else if (isSelected && !isAnswer) {
                  btnClass =
                    "border-red-500 bg-red-50 text-red-900 dark:bg-red-950/50 dark:text-red-200";
                } else {
                  btnClass =
                    "border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40";
                }
              }

              return (
                <button
                  key={key}
                  type="button"
                  disabled={Boolean(selectedOpt) || submitting}
                  onClick={() => handlePracticeSelect(key)}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left font-medium transition ${btnClass}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {key}
                  </span>
                  <span className="flex-1">{optText}</span>
                  {selectedOpt && isAnswer && (
                    <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
                  )}
                  {selectedOpt && isSelected && !isAnswer && (
                    <XCircle size={20} className="shrink-0 text-red-600" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOpt && (
            <div className="mt-6 space-y-4">
              {lastFeedback?.masteredNow ? (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <Sparkles size={18} />
                  Mastered! You answered this right 2 times in a row — cleared from active list.
                </div>
              ) : null}

              {explanationText && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm leading-relaxed text-slate-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-slate-200">
                  <div className="mb-1 text-xs font-bold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                    {lang === "hi" ? "व्याख्या / सूत्र" : "Explanation / Formula"}
                  </div>
                  {explanationText}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-blue-700"
                >
                  {currentIdx + 1 >= practiceQueue.length ? "Finish Revision" : "Next Question"}
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =====================================
  // MAIN MISTAKE NOTEBOOK DASHBOARD VIEW
  // =====================================
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <NotebookPen size={14} />
              Mistakes + Mastered + Saved in One Place
            </div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Revision Hub
            </h1>
            <p className="max-w-xl text-sm text-blue-50">
              Every wrong and skipped question from your Mock Tests is collected here automatically. Answer a question right 2 times in a row to mark it Mastered.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl bg-white/15 px-4 py-3 text-center backdrop-blur-xs">
              <div className="text-2xl font-extrabold">{summary.activeCount}</div>
              <div className="text-[11px] font-medium text-blue-100">
                Needs Revision
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-3 text-center backdrop-blur-xs">
              <div className="text-2xl font-extrabold">{summary.masteredCount}</div>
              <div className="text-[11px] font-medium text-blue-100">
                Mastered
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-3 text-center backdrop-blur-xs">
              <div className="text-2xl font-extrabold">{savedItems.length}</div>
              <div className="text-[11px] font-medium text-blue-100">
                Saved
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 px-4 py-3 text-center backdrop-blur-xs">
              <div className="text-2xl font-extrabold">
                {summary.clearedPercentage}%
              </div>
              <div className="text-[11px] font-medium text-blue-100">
                Cleared
              </div>
            </div>
          </div>
        </div>

        {/* Mastery Progress Bar */}
        {summary.totalTracked > 0 && (
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-blue-50">
              <span>Overall Mistake Clearance Progress</span>
              <span>
                {summary.masteredCount} / {summary.totalTracked} cleared
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-emerald-300 transition-all duration-500"
                style={{ width: `${summary.clearedPercentage}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setTab("ACTIVE")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === "ACTIVE"
                  ? "bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              Needs Revision ({summary.activeCount})
            </button>
            <button
              type="button"
              onClick={() => setTab("MASTERED")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === "MASTERED"
                  ? "bg-white text-emerald-600 shadow-xs dark:bg-slate-900 dark:text-emerald-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              Mastered ({summary.masteredCount})
            </button>
            <button
              type="button"
              onClick={() => setTab("SAVED")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                tab === "SAVED"
                  ? "bg-white text-amber-600 shadow-xs dark:bg-slate-900 dark:text-amber-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              Saved ({savedItems.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Languages size={15} />
              {lang === "en" ? "हिंदी" : "English"}
            </button>

            {tab === "ACTIVE" && filteredItems.length > 0 && (
              <button
                type="button"
                onClick={() => startPractice(filteredItems)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Play size={16} />
                Re-test My Mistakes ({Math.min(filteredItems.length, 25)})
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search question, subject, or chapter..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <select
            value={selectedSubject}
            onChange={(e) => {
              setSelectedSubject(e.target.value);
              setSelectedChapter("All");
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Subjects</option>
            {subjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          <select
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="All">All Chapters</option>
            {availableChapters.map((c) => (
              <option key={`${c.subject}-${c.chapter}`} value={c.chapter}>
                {c.chapter} ({tab === "ACTIVE" ? c.activeCount : c.masteredCount})
              </option>
            ))}
          </select>
        </div>

        {/* Weak Chapter Quick Chips */}
        {tab === "ACTIVE" && chapters.some((c) => c.activeCount > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Flame size={14} />
              Weak Chapters:
            </span>
            {chapters
              .filter((c) => c.activeCount > 0)
              .slice(0, 6)
              .map((c) => (
                <button
                  key={`${c.subject}-${c.chapter}`}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(c.subject);
                    setSelectedChapter(c.chapter);
                  }}
                  className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300"
                >
                  {c.chapter} • {c.activeCount}
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Content List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 size={28} className="animate-spin text-blue-600" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <AlertCircle size={36} className="mx-auto mb-3 text-slate-400" />
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {tab === "ACTIVE"
              ? "No pending mistakes found!"
              : tab === "SAVED"
              ? "No saved questions yet"
              : "No mastered questions yet"}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {tab === "ACTIVE"
              ? "Great job! Any wrong or skipped question from your Mock Tests will automatically appear here."
              : "Practice your pending mistakes and answer a question right 2 times in a row to clear it."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => {
            const isExpanded = expandedIds.has(String(item.questionId));
            const expText = getLocalizedText(item, "explanation", lang);

            return (
              <div
                key={String(item.questionId)}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-200 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {item.subject}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {item.chapter}
                    </span>
                    {item.wrongCount > 0 && (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950/60 dark:text-red-300">
                        Wrong {item.wrongCount}x
                      </span>
                    )}
                    {item.skippedCount > 0 && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        Skipped {item.skippedCount}x
                      </span>
                    )}
                    {tab === "SAVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <BookmarkCheck size={12} />
                        Saved
                      </span>
                    ) : item.status === "MASTERED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 size={12} />
                        Mastered
                      </span>
                    ) : (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        Streak {item.correctStreak}/{item.streakTarget || 2}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleBookmark(item.questionId)}
                      title="Save question"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
                    >
                      {item.isBookmarked ? (
                        <BookmarkCheck size={18} className="text-blue-600" />
                      ) : (
                        <Bookmark size={18} />
                      )}
                    </button>
                    {tab !== "SAVED" && (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(item.questionId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {item.status === "ACTIVE" ? (
                        <>
                          <CheckCircle2 size={13} className="text-emerald-600" />
                          Mark Mastered
                        </>
                      ) : (
                        <>
                          <RotateCcw size={13} />
                          Revise Again
                        </>
                      )}
                    </button>
                    )}
                  </div>
                </div>

                <p className="text-base font-semibold leading-relaxed text-slate-900 dark:text-white">
                  {getLocalizedText(item, "question", lang)}
                </p>

                <button
                  type="button"
                  onClick={() => toggleExpand(item.questionId)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  {isExpanded ? "Hide Answer & Explanation" : "View Answer & Formula"}
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {isExpanded && (
                  <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {OPTION_KEYS.map((key) => {
                        const isAns = key === item.correctAnswer;
                        const isLastWrong =
                          item.lastSelectedAnswer === key && !isAns;
                        return (
                          <div
                            key={key}
                            className={`rounded-xl border px-3 py-2 text-sm ${
                              isAns
                                ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                                : isLastWrong
                                ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                                : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300"
                            }`}
                          >
                            <span className="mr-1.5 font-bold">{key}.</span>
                            {getLocalizedText(item, `option${key}`, lang)}
                          </div>
                        );
                      })}
                    </div>

                    {expText && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-sm leading-relaxed text-slate-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-slate-200">
                        <span className="mr-1.5 font-bold text-blue-700 dark:text-blue-400">
                          {lang === "hi" ? "व्याख्या:" : "Explanation:"}
                        </span>
                        {expText}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MistakeNotebookPage;
