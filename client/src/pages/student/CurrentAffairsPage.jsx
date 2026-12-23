import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  HelpCircle,
  Languages,
  Newspaper,
  Search,
  XCircle,
} from "lucide-react";
import studentHubService from "../../services/studentHubService";

const CATEGORIES = [
  { key: "All", hi: "सभी" },
  { key: "National", hi: "राष्ट्रीय" },
  { key: "Bihar", hi: "बिहार" },
  { key: "International", hi: "अंतर्राष्ट्रीय" },
  { key: "Economy", hi: "अर्थव्यवस्था" },
  { key: "Sports", hi: "खेल" },
  { key: "Science & Tech", hi: "विज्ञान एवं तकनीक" },
  { key: "Polity", hi: "राजव्यवस्था" },
  { key: "Awards", hi: "पुरस्कार" },
];

const LANG_STORAGE_KEY = "AbhyasVeda_ca_lang";

function CurrentAffairsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [quizAnswers, setQuizAnswers] = useState({});
  const [globalLang, setGlobalLang] = useState(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || "en";
    } catch {
      return "en";
    }
  });
  const [cardLangOverrides, setCardLangOverrides] = useState({});

  const handleGlobalLangChange = (lang) => {
    setGlobalLang(lang);
    setCardLangOverrides({});
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  };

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

  const isGlobalHi = globalLang === "hi";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              {isGlobalHi ? "दैनिक करंट अफेयर्स" : "Daily Current Affairs"}
            </h1>
            <p className="mt-1 text-sm text-blue-100">
              {isGlobalHi
                ? "SSC, Railway, Bihar Police, Daroga और BPSC के लिए रोज़ाना मुख्य समाचार एवं त्वरित क्विज़।"
                : "Exam-focused news digest with 1-tap quick quizzes for SSC, Railway, Bihar Police, Daroga & BPSC."}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Global English | हिंदी Switcher */}
            <div className="inline-flex self-start rounded-xl bg-white/15 p-1 ring-1 ring-white/25">
              <button
                type="button"
                onClick={() => handleGlobalLangChange("en")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  globalLang === "en"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-white hover:bg-white/10"
                }`}
              >
                <Languages size={13} />
                English
              </button>
              <button
                type="button"
                onClick={() => handleGlobalLangChange("hi")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  globalLang === "hi"
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-white hover:bg-white/10"
                }`}
              >
                हिंदी
              </button>
            </div>

            <div className="relative w-full sm:w-60">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-200"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isGlobalHi ? "टॉपिक खोजें..." : "Search topic..."}
                className="w-full rounded-xl bg-white/15 py-2 pl-9 pr-3 text-sm text-white placeholder-blue-100 ring-1 ring-white/25 focus:bg-white/20 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setCategory(cat.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              category === cat.key
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
            }`}
          >
            {isGlobalHi ? cat.hi : cat.key}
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
            {isGlobalHi
              ? "अभी कोई करंट अफेयर्स उपलब्ध नहीं है"
              : "No Current Affairs Posted Yet"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isGlobalHi
              ? "एडमिन द्वारा प्रकाशित दैनिक अपडेट यहाँ दिखाई देंगे।"
              : "Daily updates published by your coaching admin will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const selectedIdx = quizAnswers[item._id];
            const hasHindi = Boolean(item.titleHindi || item.summaryHindi);
            const activeLang = cardLangOverrides[item._id] || globalLang;
            const showHi = activeLang === "hi" && hasHindi;

            const displayTitle = showHi
              ? item.titleHindi || item.title
              : item.title;
            const displaySummary = showHi
              ? item.summaryHindi || item.summary
              : item.summary;

            const hasEnQuiz =
              Boolean(item.quizQuestion) &&
              Array.isArray(item.quizOptions) &&
              item.quizOptions.length === 4;
            const hasHiQuiz =
              Boolean(item.quizQuestionHindi) &&
              Array.isArray(item.quizOptionsHindi) &&
              item.quizOptionsHindi.length === 4;
            const hasQuiz = hasEnQuiz || hasHiQuiz;

            const displayQuizQuestion =
              showHi && hasHiQuiz
                ? item.quizQuestionHindi
                : item.quizQuestion || item.quizQuestionHindi;
            const displayQuizOptions =
              showHi && hasHiQuiz
                ? item.quizOptionsHindi
                : hasEnQuiz
                  ? item.quizOptions
                  : item.quizOptionsHindi;
            const displayQuizExplanation =
              showHi && item.quizExplanationHindi
                ? item.quizExplanationHindi
                : item.quizExplanation || item.quizExplanationHindi;

            const catObj = CATEGORIES.find((c) => c.key === item.category);

            return (
              <article
                key={item._id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {showHi && catObj ? catObj.hi : item.category}
                    </span>

                    {/* Per-card quick language toggle when bilingual */}
                    {hasHindi ? (
                      <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() =>
                            setCardLangOverrides((prev) => ({
                              ...prev,
                              [item._id]: "en",
                            }))
                          }
                          className={`rounded-full px-2.5 py-0.5 transition ${
                            !showHi
                              ? "bg-emerald-600 text-white"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          EN
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCardLangOverrides((prev) => ({
                              ...prev,
                              [item._id]: "hi",
                            }))
                          }
                          className={`rounded-full px-2.5 py-0.5 transition ${
                            showHi
                              ? "bg-orange-500 text-white"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          हिंदी
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <CalendarDays size={14} />
                    {new Date(item.date || item.createdAt).toLocaleDateString(
                      "en-IN",
                      { day: "2-digit", month: "short", year: "numeric" }
                    )}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 sm:text-xl">
                  {displayTitle}
                </h2>

                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                  {displaySummary}
                </p>

                {/* Interactive Quick Quiz */}
                {hasQuiz && (
                  <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-blue-700">
                      <HelpCircle size={15} />
                      {showHi
                        ? "त्वरित अभ्यास प्रश्न"
                        : "Quick Practice Question"}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {displayQuizQuestion}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {displayQuizOptions.map((opt, idx) => {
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
                            {selectedIdx !== undefined &&
                              isPicked &&
                              !isRight && (
                                <XCircle
                                  size={16}
                                  className="shrink-0 text-red-600"
                                />
                              )}
                          </button>
                        );
                      })}
                    </div>

                    {selectedIdx !== undefined && displayQuizExplanation && (
                      <p className="mt-3 text-xs leading-5 text-slate-700">
                        <strong>{showHi ? "व्याख्या:" : "Note:"}</strong>{" "}
                        {displayQuizExplanation}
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
