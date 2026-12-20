import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Trash2,
} from "lucide-react";
import studentHubService from "../../services/studentHubService";

function SavedQuestionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [language, setLanguage] = useState("english");
  const [revealedMap, setRevealedMap] = useState({});

  const loadBookmarks = async () => {
    try {
      setLoading(true);
      const list = await studentHubService.getBookmarks();
      setItems(list);
    } catch {
      toast.error("Failed to load saved questions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookmarks();
  }, []);

  const subjects = useMemo(
    () => [...new Set(items.map((i) => i.subject).filter(Boolean))],
    [items]
  );

  const filtered = useMemo(() => {
    if (selectedSubject === "All") return items;
    return items.filter((i) => i.subject === selectedSubject);
  }, [items, selectedSubject]);

  const handleRemove = async (questionId) => {
    try {
      await studentHubService.toggleBookmark(questionId);
      setItems((prev) => prev.filter((item) => item._id !== questionId));
      toast.success("Removed from saved questions.");
    } catch {
      toast.error("Failed to remove bookmark.");
    }
  };

  const isHindi = language === "hindi";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Saved Questions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Revise tricky or bookmarked questions before your exam.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setLanguage((prev) => (prev === "english" ? "hindi" : "english"))
          }
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <Globe size={16} />
          {isHindi ? "हिंदी Mode" : "English Mode"}
        </button>
      </div>

      {/* Subject Filter */}
      {subjects.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {["All", ...subjects].map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSelectedSubject(subj)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                selectedSubject === subj
                  ? "bg-blue-600 text-white"
                  : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Bookmark size={36} className="mx-auto text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-700">
            No Saved Questions Yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Tap the Save button during Chapter Tests to build your personal
            revision bank.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((q, idx) => {
            const revealed = Boolean(revealedMap[q._id]);
            const qText = isHindi && q.questionHindi ? q.questionHindi : q.question;
            const expText =
              isHindi && q.explanationHindi ? q.explanationHindi : q.explanation;
            const opts = [
              { key: "A", text: isHindi && q.optionAHindi ? q.optionAHindi : q.optionA },
              { key: "B", text: isHindi && q.optionBHindi ? q.optionBHindi : q.optionB },
              { key: "C", text: isHindi && q.optionCHindi ? q.optionCHindi : q.optionC },
              { key: "D", text: isHindi && q.optionDHindi ? q.optionDHindi : q.optionD },
            ];

            return (
              <div
                key={q._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {q.subject}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      {q.chapter}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(q._id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>

                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  {idx + 1}. {qText}
                </h3>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {opts.map((opt) => {
                    const isAns = revealed && opt.key === q.correctAnswer;
                    return (
                      <div
                        key={opt.key}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                          isAns
                            ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-900"
                            : "border-slate-200 bg-slate-50/50 text-slate-700"
                        }`}
                      >
                        <span>
                          <strong>{opt.key}.</strong> {opt.text}
                        </span>
                        {isAns && (
                          <CheckCircle2 size={16} className="text-emerald-600" />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedMap((prev) => ({
                        ...prev,
                        [q._id]: !prev[q._id],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    {revealed ? <EyeOff size={15} /> : <Eye size={15} />}
                    {revealed ? "Hide Answer" : "Show Answer & Explanation"}
                  </button>
                </div>

                {revealed && expText && (
                  <div className="mt-3 rounded-xl bg-emerald-50/70 p-3.5 text-xs leading-5 text-slate-800 sm:text-sm">
                    <strong>Explanation:</strong> {expText}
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

export default SavedQuestionsPage;
