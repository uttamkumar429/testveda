import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Clock,
  CheckCircle2,
  PlayCircle,
  Lock,
  Trophy,
  Globe,
  CalendarClock,
  Crown,
  Sparkles,
} from "lucide-react";
import testSeriesService from "../../services/testSeriesService";

const TYPE_FILTERS = [
  "All",
  "Full Length",
  "Subject Wise",
  "Sectional",
  "Previous Year",
  "Mini Mock",
  "Free Only",
];

function TestSeriesDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [series, setSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("All");

  useEffect(() => {
    const loadDetail = async () => {
      try {
        setLoading(true);
        const data = await testSeriesService.getSeriesDetail(id);
        setSeries(data);
      } catch {
        toast.error("Failed to load test series details.");
      } finally {
        setLoading(false);
      }
    };
    loadDetail();
  }, [id]);

  const availableFilters = useMemo(() => {
    if (!series?.tests) return ["All"];
    return TYPE_FILTERS.filter((f) => {
      if (f === "All") return true;
      if (f === "Free Only") {
        return series.tests.some((t) => !t.exam.isPaid);
      }
      return series.tests.some((t) => t.testType === f);
    });
  }, [series]);

  const filteredTests = useMemo(() => {
    if (!series?.tests) return [];
    if (typeFilter === "All") return series.tests;
    if (typeFilter === "Free Only") {
      return series.tests.filter((t) => !t.exam.isPaid);
    }
    return series.tests.filter((t) => t.testType === typeFilter);
  }, [series, typeFilter]);

  const passLabel =
    series?.requiredCategory === "BOARD"
      ? "RankPe Board Pass"
      : "RankPe Govt Exam Pass";

  const handleAction = (item) => {
    const { exam, isAttempted, attemptId } = item;

    if (isAttempted && attemptId) {
      navigate(`/student/result/${attemptId}`);
      return;
    }

    if (exam.status === "UPCOMING") {
      toast.info("This mock test is scheduled for a future time.");
      return;
    }

    if (exam.status === "EXPIRED") {
      toast.error("This mock test window has ended.");
      return;
    }

    if (exam.isPaid && !exam.isPurchased) {
      toast.info(`Unlock all tests in this series with ${passLabel}.`);
      navigate("/student/subscription");
      return;
    }

    navigate("/student/exam/instructions", {
      state: { exam },
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="h-44 animate-pulse rounded-2xl bg-white p-6" />
        <div className="h-24 animate-pulse rounded-2xl bg-white p-6" />
        <div className="h-24 animate-pulse rounded-2xl bg-white p-6" />
      </div>
    );
  }

  if (!series) {
    return (
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-semibold text-slate-800">
          Test Series not found.
        </p>
        <button
          type="button"
          onClick={() => navigate("/student/test-series")}
          className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Back to Test Series
        </button>
      </div>
    );
  }

  const showPassBanner = series.isPaid && !series.hasPassAccess;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <button
        type="button"
        onClick={() => navigate("/student/test-series")}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-600"
      >
        <ArrowLeft size={16} />
        <span>Back to All Test Series</span>
      </button>

      {/* Series Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold">
            {series.examCategory}
          </span>
          <span className="rounded-lg bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-300">
            {series.badge}
          </span>
          {series.isPaid ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/25 px-2.5 py-1 text-xs font-semibold text-amber-200">
              <Crown size={12} /> {passLabel}
            </span>
          ) : (
            <span className="rounded-lg bg-emerald-500/25 px-2.5 py-1 text-xs font-semibold text-emerald-200">
              100% Free Series
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-blue-100">
            <Globe size={12} /> {series.language}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{series.title}</h1>
        {series.description && (
          <p className="mt-2 max-w-2xl text-sm text-blue-100">
            {series.description}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-blue-200">Total Mock Tests</p>
            <p className="mt-0.5 text-xl font-bold">{series.totalTests}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-blue-200">Free Demo Tests</p>
            <p className="mt-0.5 text-xl font-bold">{series.freeTestsCount}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-blue-200">Completed</p>
            <p className="mt-0.5 text-xl font-bold">{series.attemptedCount}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-3">
            <p className="text-xs text-blue-200">Progress</p>
            <p className="mt-0.5 text-xl font-bold">
              {series.progressPercent}%
            </p>
          </div>
        </div>

        {showPassBanner && (
          <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-amber-300" />
              <p className="text-xs text-amber-100 sm:text-sm">
                <strong className="text-white">Mock #1 is Free Demo!</strong>{" "}
                Try it first, then unlock all remaining tests across every{" "}
                {series.requiredCategory === "BOARD" ? "Board" : "Govt Exam"}{" "}
                series with one {passLabel}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/student/subscription")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              <Crown size={14} />
              <span>Unlock Pass</span>
            </button>
          </div>
        )}
      </div>

      {/* Type Filter Pills */}
      {availableFilters.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {availableFilters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setTypeFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                typeFilter === f
                  ? "bg-blue-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Mock Tests List */}
      {filteredTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No tests match the selected filter.
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredTests.map((item, idx) => {
            const { exam, isAttempted, isFreeDemo } = item;
            const isLocked = exam.isPaid && !exam.isPurchased && !isAttempted;

            return (
              <div
                key={`${exam._id}-${idx}`}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-200 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                      #{item.order}
                    </span>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                      {item.testType}
                    </span>
                    {!exam.isPaid ? (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        {isFreeDemo ? "FREE DEMO" : "FREE"}
                      </span>
                    ) : (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                        {exam.isPurchased ? "UNLOCKED" : "PASS LOCKED"}
                      </span>
                    )}
                    {isAttempted && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 size={12} />
                        Score: {item.obtainedMarks}/{exam.totalMarks} (
                        {item.percentage}%)
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-900">
                    {item.label ? `${item.label} — ${exam.title}` : exam.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen size={13} /> {exam.totalQuestions} Questions
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award size={13} /> {exam.totalMarks} Marks
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} /> {exam.duration} mins
                    </span>
                    {exam.status === "UPCOMING" && exam.startTime && (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <CalendarClock size={13} /> Starts{" "}
                        {new Date(exam.startTime).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {isAttempted ? (
                    <button
                      type="button"
                      onClick={() => handleAction(item)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
                    >
                      <Trophy size={16} />
                      <span>View Result</span>
                    </button>
                  ) : exam.status === "UPCOMING" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-700">
                      <CalendarClock size={15} />
                      Upcoming
                    </span>
                  ) : exam.status === "EXPIRED" ? (
                    <span className="inline-flex items-center rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500">
                      Ended
                    </span>
                  ) : isLocked ? (
                    <button
                      type="button"
                      onClick={() => handleAction(item)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-600 sm:w-auto"
                    >
                      <Lock size={15} />
                      <span>Unlock with Pass</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAction(item)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
                    >
                      <PlayCircle size={16} />
                      <span>{isFreeDemo ? "Start Free Demo" : "Start Mock Test"}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TestSeriesDetailPage;
