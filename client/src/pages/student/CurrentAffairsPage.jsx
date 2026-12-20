import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  HelpCircle,
  Newspaper,
  Search,
  XCircle,
} from "lucide-react";
import studentHubService from "../../services/studentHubService";

const CATEGORIES = [
  "All",
  "National",
  "Bihar",
  "International",
  "Economy",
  "Sports",
  "Science & Tech",
  "Polity",
  "Awards",
];

function CurrentAffairsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [quizAnswers, setQuizAnswers] = useState({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const list = await studentHubService.getCurrentAffairs({
          category,
          search,
        });
        if (active) setItems(list);
      } catch {
        toast.error("Failed to load current affairs.");
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = setTimeout(load, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Daily Current Affairs
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              Exam-focused news digest with 1-tap quick quizzes for SSC,
              Railway, Bihar Police, Daroga & BPSC.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-200"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic..."
              className="w-full rounded-xl bg-white/15 py-2 pl-9 pr-3 text-sm text-white placeholder-blue-100 ring-1 ring-white/25 focus:bg-white/20 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              category === cat
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Newspaper size={36} className="mx-auto text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-700">
            No Current Affairs Posted Yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Daily updates published by your coaching admin will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const selectedIdx = quizAnswers[item._id];
            const hasQuiz =
              Boolean(item.quizQuestion) &&
              Array.isArray(item.quizOptions) &&
              item.quizOptions.length === 4;

            return (
              <article
                key={item._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    {item.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <CalendarDays size={14} />
                    {new Date(item.date || item.createdAt).toLocaleDateString(
                      "en-IN",
                      { day: "2-digit", month: "short", year: "numeric" }
                    )}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 sm:text-xl">
                  {item.title}
                </h2>

                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                  {item.summary}
                </p>

                {/* Interactive Quick Quiz */}
                {hasQuiz && (
                  <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-blue-700">
                      <HelpCircle size={15} />
                      Quick Practice Question
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {item.quizQuestion}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {item.quizOptions.map((opt, idx) => {
                        const isPicked = selectedIdx === idx;
                        const isRight = idx === Number(item.quizAnswerIndex);
                        let cls =
                          "border-slate-200 bg-white text-slate-800 hover:border-blue-400";
                        if (selectedIdx !== undefined) {
                          if (isRight) {
                            cls =
                              "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold";
                          } else if (isPicked) {
                            cls = "border-red-500 bg-red-50 text-red-900";
                          } else {
                            cls = "border-slate-200 bg-white/60 text-slate-500";
                          }
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={selectedIdx !== undefined}
                            onClick={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [item._id]: idx,
                              }))
                            }
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition sm:text-sm ${cls}`}
                          >
                            <span>
                              {String.fromCharCode(65 + idx)}. {opt}
                            </span>
                            {selectedIdx !== undefined && isRight && (
                              <CheckCircle2
                                size={16}
                                className="shrink-0 text-emerald-600"
                              />
                            )}
                            {selectedIdx !== undefined && isPicked && !isRight && (
                              <XCircle
                                size={16}
                                className="shrink-0 text-red-600"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedIdx !== undefined && item.quizExplanation && (
                      <p className="mt-3 text-xs leading-5 text-slate-700">
                        <strong>Note:</strong> {item.quizExplanation}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default CurrentAffairsPage;
