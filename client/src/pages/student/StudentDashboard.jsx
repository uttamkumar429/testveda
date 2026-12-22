import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  Flame,
  Trophy,
  TrendingUp,
  Target,
  Play,
  ArrowRight,
  AlertCircle,
  BookOpen,
  Megaphone,
  X,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

import { fetchDashboardThunk } from "../../redux/studentDashboard";
import { fetchAnnouncements } from "../../redux/studentAnnouncement/announcementThunk";
import { selectAnnouncements } from "../../redux/studentAnnouncement/announcementSelectors";

import UpcomingExams from "../../components/students/dashboard/UpcomingExams";
import RecentResultTable from "../../components/students/dashboard/RecentResultTable";
import PerformanceChart from "../../components/students/dashboard/PerformanceChart";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
};

const isBoardExam = (examName = "") => {
  const lower = String(examName).toLowerCase();
  return (
    lower.includes("board") ||
    lower.includes("class 10") ||
    lower.includes("class 12") ||
    lower.includes("class 9") ||
    lower.includes("class 11") ||
    lower.includes("cbse") ||
    lower.includes("icse") ||
    lower.includes("matric") ||
    lower.includes("inter")
  );
};

const getSmartWelcomeLine = ({
  preferredExam,
  availableExams,
  pendingMistakes,
  bestScore,
}) => {
  const board = isBoardExam(preferredExam);

  if (!preferredExam) {
    return "Set your target exam to unlock tailored mock tests, smart revision, and performance insights.";
  }

  if (availableExams > 0) {
    return board
      ? `You have ${availableExams} scheduled ${preferredExam} test${availableExams > 1 ? "s" : ""} waiting — stay calm and give your best shot!`
      : `You have ${availableExams} scheduled ${preferredExam} exam${availableExams > 1 ? "s" : ""} live — test your speed and accuracy today!`;
  }

  if (pendingMistakes > 0) {
    return board
      ? `Revise your ${pendingMistakes} pending mistake${pendingMistakes > 1 ? "s" : ""} today to boost your ${preferredExam} board score.`
      : `Fix your ${pendingMistakes} pending mistake${pendingMistakes > 1 ? "s" : ""} and sharpen your accuracy for ${preferredExam} today.`;
  }

  if (bestScore > 0) {
    return board
      ? `Every focused practice session brings you closer to a top ${preferredExam} score — let's beat your ${bestScore}% best!`
      : `Consistent timed practice wins selection — let's beat your ${bestScore}% personal best in ${preferredExam}!`;
  }

  return board
    ? `Start your ${preferredExam} preparation strong with a chapter test or model paper today.`
    : `Kick off your ${preferredExam} preparation with a timed mock test to benchmark your level.`;
};

function StudentDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [dismissNotice, setDismissNotice] = useState(false);

  const announcements = useSelector(selectAnnouncements) || [];
  const profileState = useSelector((state) => state.studentProfile?.profile);
  const {
    loading,
    error,
    student,
    stats,
    nextRecommendedTest,
    subjectStrength = [],
    upcoming = [],
    recentResults = [],
    performance = [],
  } = useSelector((state) => state.studentDashboard);

  useEffect(() => {
    dispatch(fetchDashboardThunk());
    dispatch(fetchAnnouncements(3));
  }, [dispatch]);

  const preferredExam = student?.preferredExam || "";
  const fullName = profileState?.fullName || student?.fullName || "Student";
  const firstName = fullName.trim().split(" ")[0];
  const avatarUrl = profileState?.profilePhoto || student?.profilePhoto || "";
  const initials = fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "S";
  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const latestAnnouncement =
    !dismissNotice && announcements.length > 0 ? announcements[0] : null;

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-20 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800"
            />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-44 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        <p className="font-semibold">{error}</p>
        <button
          type="button"
          onClick={() => dispatch(fetchDashboardThunk())}
          className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const availableExams = Number(stats?.availableExams || 0);
  const completedExams = Number(stats?.completedExams || 0);
  const averageScore = Number(stats?.averageScore || 0);
  const bestScore = Number(stats?.bestScore || 0);
  const studyStreak = Number(stats?.studyStreak || 0);
  const pendingMistakes = Number(stats?.pendingMistakes || 0);

  return (
    <div className="space-y-6">
      {/* 1. Dismissible Pinned Announcement Strip (Only renders if an announcement exists) */}
      {latestAnnouncement && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex min-w-0 items-center gap-2.5">
            <Megaphone size={16} className="shrink-0 text-amber-600" />
            <p className="truncate font-medium">
              <strong className="mr-1.5">{latestAnnouncement.title}:</strong>
              {latestAnnouncement.message || latestAnnouncement.content}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissNotice(true)}
            aria-label="Dismiss announcement"
            className="shrink-0 rounded-lg p-1 text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/40"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* 2. Slim Personalized Welcome Bar */}
      <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 px-6 py-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <button
            type="button"
            onClick={() => navigate("/student/profile")}
            title="Open Profile & Photo"
            className="shrink-0 rounded-full ring-2 ring-white/40 transition hover:scale-105 hover:ring-white"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-14 w-14 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/20 text-lg font-extrabold text-white backdrop-blur-xs">
                {initials}
              </span>
            )}
          </button>

          <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            {getGreeting()}, {firstName} 👋
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-blue-100/95">
            {getSmartWelcomeLine({
              preferredExam,
              availableExams,
              pendingMistakes,
              bestScore,
            })}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {preferredExam ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                  <Target size={13} />
                  {preferredExam}
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/student/settings")}
                  className="inline-flex items-center gap-1 rounded-full border border-white/25 px-2.5 py-1 text-xs font-medium text-blue-50 transition hover:bg-white/15"
                >
                  <SlidersHorizontal size={12} />
                  Change
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate("/student/settings")}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 transition hover:bg-amber-300"
              >
                <Target size={13} />
                Set Your Target Exam →
              </button>
            )}
          </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold backdrop-blur-xs">
            <Flame
              size={15}
              className={studyStreak > 0 ? "text-amber-300" : "text-blue-200"}
            />
            <span>
              {studyStreak > 0
                ? `${studyStreak}-Day Streak`
                : "Start Streak Today"}
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-medium text-blue-50">
            <Calendar size={14} />
            <span>{todayLabel}</span>
          </div>
        </div>
      </div>

      {/* 3. Three Crisp KPI Cards (Zero Sidebar Duplication) */}
      <section className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate("/student/exams")}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-blue-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Scheduled Exams
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {availableExams}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Mix, Weekly, Pre-Board &amp; Daily Quiz
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <Calendar size={22} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/student/results/history")}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Average Score
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {averageScore}%
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Across {completedExams} {completedExams === 1 ? "test" : "tests"}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <TrendingUp size={22} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate("/student/results/history")}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-emerald-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Best Score
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-slate-900 dark:text-slate-100">
              {bestScore}%
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {bestScore > 0 ? "Your personal best" : "Attempt your first test"}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Trophy size={22} />
          </div>
        </button>
      </section>

      {/* 4. Compact 2-Column Smart Action + Subject Strength Row */}
      <section className="grid gap-5 lg:grid-cols-2">
        {/* Left: Exam-Preference Recommended Next Step */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                <Play size={13} />
                Recommended Next Step
              </span>
              {preferredExam && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {preferredExam}
                </span>
              )}
            </div>

            {!preferredExam ? (
              <div className="mt-4">
                <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Select your Target Exam to personalize your dashboard
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  We will match tests, analytics, and practice sets to your exact syllabus.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/student/settings")}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  Choose Target Exam <ArrowRight size={14} />
                </button>
              </div>
            ) : nextRecommendedTest ? (
              <div className="mt-3.5">
                <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {nextRecommendedTest.isScheduled
                    ? "Live Scheduled Exam"
                    : "Unattempted Mock Test"}
                </span>
                <h2 className="mt-2 line-clamp-1 text-base font-bold text-slate-900 dark:text-slate-100">
                  {nextRecommendedTest.title}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>{nextRecommendedTest.subject}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} /> {nextRecommendedTest.duration} min
                  </span>
                  <span>•</span>
                  <span>{nextRecommendedTest.totalQuestions} Qs</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/student/exam/instructions", {
                        state: { exam: nextRecommendedTest },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                  >
                    Start Now <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/student/mock-tests")}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    All Mocks
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-3">
                <CheckCircle2
                  size={20}
                  className="mt-0.5 shrink-0 text-emerald-500"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    All live tests for {preferredExam} completed!
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Sharpen weak chapters using Chapter Tests or revise past mistakes.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Slim 1-line pending mistakes nudge if > 0 */}
          {pendingMistakes > 0 && (
            <button
              type="button"
              onClick={() => navigate("/student/mistake-notebook")}
              className="mt-4 flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2 text-left text-xs font-semibold text-amber-900 transition hover:bg-amber-100/70 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
            >
              <span className="inline-flex items-center gap-1.5">
                <AlertCircle size={14} className="text-amber-600" />
                {pendingMistakes} mistake{pendingMistakes > 1 ? "s" : ""} pending
                review
              </span>
              <span className="text-amber-700 dark:text-amber-300">
                Revise →
              </span>
            </button>
          )}
        </div>

        {/* Right: Subject-Wise Strength & Weakness */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              <BookOpen size={14} className="text-indigo-600" />
              Subject Strength
            </span>
            <button
              type="button"
              onClick={() => navigate("/student/chapter-tests")}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Practice Chapters →
            </button>
          </div>

          {subjectStrength.length === 0 ? (
            <div className="flex h-36 flex-col items-center justify-center text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No subject data yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                Complete a test to see which subjects are strong and which need focus.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {subjectStrength.map((item) => {
                const isWeak = item.avgScore < 50;
                const isStrong = item.avgScore >= 75;
                const barColor = isStrong
                  ? "bg-emerald-500"
                  : isWeak
                    ? "bg-rose-500"
                    : "bg-amber-500";
                const tagColor = isStrong
                  ? "text-emerald-600 dark:text-emerald-400"
                  : isWeak
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-amber-600 dark:text-amber-400";

                return (
                  <div key={item.subject}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {item.subject}
                        <span className="ml-1.5 font-normal text-slate-400">
                          ({item.attempts})
                        </span>
                      </span>
                      <span className={`font-bold ${tagColor}`}>
                        {item.avgScore}%{" "}
                        <span className="font-medium">
                          {isWeak
                            ? "• Focus"
                            : isStrong
                              ? "• Strong"
                              : "• Good"}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(4, item.avgScore))}%`,
                        }}
                        className={`h-full rounded-full transition-all ${barColor}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 5. Upcoming Scheduled Exams (Auto-hidden when empty!) */}
      {upcoming.length > 0 && <UpcomingExams exams={upcoming} />}

      {/* 6. Recent Results + Performance Trend */}
      <div className="grid gap-6 xl:grid-cols-2">
        <RecentResultTable results={recentResults} />
        <PerformanceChart data={performance} />
      </div>
    </div>
  );
}

export default StudentDashboard;
