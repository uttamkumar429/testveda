import { useEffect, useMemo, useState } from "react";
import {
  BSEB_STREAM_OPTIONS,
  detectBsebStreamTag,
  getSavedBsebStream,
  isClass12Board,
  matchesBsebStream,
  saveBsebStream,
} from "../../utils/bsebStream";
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
  Settings2,
} from "lucide-react";
import testSeriesService from "../../services/testSeriesService";

function TestSeriesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [preferredExam, setPreferredExam] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedStream, setSelectedStream] = useState(() => getSavedBsebStream());

  const showStreamFilter = isClass12Board(preferredExam);

  const handleStreamChange = (val) => {
    setSelectedStream(val);
    saveBsebStream(val);
  };

  const filteredItems = useMemo(() => {
    if (!showStreamFilter) return items;
    return items.filter((series) =>
      matchesBsebStream(
        selectedStream,
        series.examCategory,
        series.title,
        series.description
      )
    );
  }, [items, showStreamFilter, selectedStream]);

  const loadSeries = async (q = search) => {
    try {
      setLoading(true);
      const data = await testSeriesService.getSeriesList({
        examCategory: "My Exam",
        search: q,
      });
      setItems(data.items || []);
      setPreferredExam(data.preferredExam || "");
    } catch {
      toast.error("Failed to load test series.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeries("");
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadSeries(search);
  };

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
            <h1 className="text-2xl font-bold sm:text-3xl">
              {preferredExam ? `${preferredExam} Test Series` : "Test Series"}
            </h1>
            <p className="max-w-xl text-sm text-blue-100 sm:text-base">
              {preferredExam
                ? `Structured full-length, sectional, and previous-year mock tests strictly tailored for ${preferredExam}.`
                : "Set your Target Exam Preference in Profile to unlock exam-specific mock test series."}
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
                placeholder={
                  preferredExam
                    ? `Search ${preferredExam} test series...`
                    : "Search test series..."
                }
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

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {preferredExam ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white">
                <Sparkles size={14} className="text-amber-300" />
                <span>
                  Your Exam Preference: <strong>{preferredExam}</strong>
                </span>
              </div>
              {showStreamFilter && (
                <select
                  value={selectedStream}
                  onChange={(e) => handleStreamChange(e.target.value)}
                  aria-label="Select 12th Board Stream"
                  className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800 shadow-xs outline-none focus:ring-2 focus:ring-amber-300"
                >
                  {BSEB_STREAM_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                onClick={() => navigate("/student/profile")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/30"
              >
                <Settings2 size={13} />
                <span>Change Exam</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-amber-300"
            >
              <Settings2 size={14} />
              <span>Set Exam Preference in Profile</span>
            </button>
          )}
        </div>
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
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Layers size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            {preferredExam
              ? `No Test Series available for ${preferredExam} yet`
              : "Exam Preference Not Set"}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {preferredExam
              ? search.trim()
                ? `No ${preferredExam} test series matched "${search.trim()}".`
                : `Admin will publish ${preferredExam} mock test series here soon. Only series matching your selected exam are shown.`
              : "Please select your Target Exam in Profile to view mock test series for your exam."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {search.trim() && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  loadSeries("");
                }}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Search
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {preferredExam ? "Change Exam Preference" : "Set Exam Preference"}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((series) => (
            <div
              key={series._id}
              className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-white p-5 shadow-xs ring-1 ring-blue-50 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Top badges */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {series.examCategory}
                    </span>
                    {showStreamFilter && (() => {
                      const sTag = detectBsebStreamTag(
                        series.examCategory,
                        series.title,
                        series.description
                      );
                      if (sTag === "All") return null;
                      return (
                        <span className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700">
                          {sTag === "Common" ? "All Streams" : sTag}
                        </span>
                      );
                    })()}
                  </div>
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
