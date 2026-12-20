import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Award,
  Search,
  BookOpen,
  Globe,
  Users,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Layers,
} from "lucide-react";
import testSeriesService from "../../services/testSeriesService";

function TestSeriesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [preferredExam, setPreferredExam] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadSeries = async (cat = selectedCategory, q = search) => {
    try {
      setLoading(true);
      const data = await testSeriesService.getSeriesList({
        examCategory: cat,
        search: q,
      });
      setItems(data.items || []);
      setCategories(data.categories || []);
      setPreferredExam(data.preferredExam || "");
    } catch {
      toast.error("Failed to load test series.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeries(selectedCategory, search);
  }, [selectedCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadSeries(selectedCategory, search);
  };

  const pillCategories = [
    "All",
    ...(preferredExam ? ["My Exam"] : []),
    ...categories,
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-600 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
              <Award size={14} />
              <span>Exam-Oriented Full Mock Test Series</span>
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">Test Series</h1>
            <p className="max-w-xl text-sm text-blue-100 sm:text-base">
              Structured full-length, sectional, and previous-year mock tests tailored to your target exam pattern.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SSC CGL, Railway NTPC, Bihar Daroga, 10th..."
                className="w-full rounded-xl border-0 bg-white py-3 pr-20 pl-10 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-white/60"
              />
              <button
                type="submit"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Search
              </button>
            </div>
          </form>
        </div>

        {preferredExam && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white">
            <Sparkles size={14} className="text-amber-300" />
            <span>
              Your Exam Preference: <strong>{preferredExam}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {pillCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
              selectedCategory === cat
                ? "bg-blue-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {cat === "My Exam" ? `My Exam (${preferredExam})` : cat}
          </button>
        ))}
      </div>

      {/* Series Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Layers size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            No Test Series available yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {selectedCategory !== "All"
              ? "Try switching to 'All' exams or check back soon for new mock series."
              : "Admin will publish exam-oriented mock test series here soon."}
          </p>
          {selectedCategory !== "All" && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All");
                setSearch("");
              }}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Show All Test Series
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((series) => (
            <div
              key={series._id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md ${
                series.matchesPreference
                  ? "border-blue-300 ring-1 ring-blue-100"
                  : "border-slate-200"
              }`}
            >
              <div>
                {/* Top badges */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {series.examCategory}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                    {series.badge || "Exam Oriented"}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 line-clamp-2">
                  {series.title}
                </h2>

                {series.description && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 line-clamp-2">
                    {series.description}
                  </p>
                )}

                {/* Stats */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="flex items-center gap-1.5">
                    <BookOpen size={14} className="text-blue-600" />
                    <span>
                      <strong>{series.totalTests}</strong> Total Tests
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <span>
                      <strong>{series.freeTestsCount}</strong> Free Tests
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Globe size={14} className="text-indigo-600" />
                    <span>{series.language}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users size={14} className="text-slate-500" />
                    <span>{series.totalParticipants} Attempted</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      Your Progress
                    </span>
                    <span className="font-semibold text-blue-700">
                      {series.attemptedCount}/{series.totalTests} (
                      {series.progressPercent}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${series.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/student/test-series/${series._id}`)}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <span>View Test Series</span>
                <ArrowRight size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default TestSeriesPage;
