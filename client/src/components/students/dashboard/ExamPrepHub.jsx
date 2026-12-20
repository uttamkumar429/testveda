import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  FileCheck2,
  GraduationCap,
  Layers,
  Newspaper,
  Settings2,
  Sparkles,
  Target,
} from "lucide-react";

import studyMaterialService from "../../../services/studyMaterialService";
import testSeriesService from "../../../services/testSeriesService";
import studentHubService from "../../../services/studentHubService";

function ExamPrepHub({ stats = {} }) {
  const navigate = useNavigate();

  const [preferredExam, setPreferredExam] = useState("");
  const [counts, setCounts] = useState({
    notes: 0,
    series: 0,
    currentAffairs: 0,
    latestHeadline: "",
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const loadHubData = async () => {
      const [notesRes, seriesRes, caRes] = await Promise.allSettled([
        studyMaterialService.getMaterials({ page: 1, limit: 1 }),
        testSeriesService.getSeriesList({ examCategory: "My Exam" }),
        studentHubService.getCurrentAffairs({ category: "All" }),
      ]);

      if (!active) return;

      let detectedExam = "";
      let notesTotal = 0;
      if (notesRes.status === "fulfilled") {
        const d = notesRes.value?.data?.data;
        detectedExam = d?.preferredExam || "";
        notesTotal = d?.pagination?.total ?? d?.materials?.length ?? 0;
      }

      let seriesTotal = 0;
      if (seriesRes.status === "fulfilled") {
        const sd = seriesRes.value?.data?.data || seriesRes.value;
        const list = Array.isArray(sd?.items)
          ? sd.items
          : Array.isArray(sd?.series)
            ? sd.series
            : Array.isArray(sd)
              ? sd
              : [];
        seriesTotal = list.length;
        if (!detectedExam && sd?.preferredExam) {
          detectedExam = sd.preferredExam;
        }
      }

      let caTotal = 0;
      let latestHeadline = "";
      if (caRes.status === "fulfilled") {
        const list = Array.isArray(caRes.value) ? caRes.value : [];
        caTotal = list.length;
        latestHeadline = list[0]?.title || "";
      }

      setPreferredExam(detectedExam);
      setCounts({
        notes: notesTotal,
        series: seriesTotal,
        currentAffairs: caTotal,
        latestHeadline,
      });
      setLoaded(true);
    };

    loadHubData();
    return () => {
      active = false;
    };
  }, []);

  const avgScore = Math.min(100, Math.max(0, Number(stats?.averageScore) || 0));
  const readinessTip =
    avgScore >= 75
      ? "Cutoff-ready zone! Keep revising with Full Mocks & Daily Current Affairs."
      : avgScore >= 50
        ? "Good momentum! Target 75%+ by attempting Full-Length Mocks & reviewing weak topics."
        : "Build strong fundamentals first with Bilingual Study Notes & Half-Length Mocks.";

  const examLabel = preferredExam || "Your Exam";

  const cards = [
    {
      title: "Full & Half Mock Tests",
      badge: `${stats?.availableExams ?? 0} live`,
      description: preferredExam
        ? `Timed full-length & half-length mocks tailored for ${preferredExam}.`
        : "Practice full-length and half-length exam-oriented mock tests.",
      cta: "Attempt Mock",
      path: "/student/mock-tests",
      icon: FileCheck2,
      iconBg: "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300",
      borderHover: "hover:border-blue-300 dark:hover:border-blue-700",
      ctaColor: "text-blue-600 dark:text-blue-400",
    },
    {
      title: "Exam Test Series",
      badge: loaded ? `${counts.series} series` : "Loading...",
      description: preferredExam
        ? `Curated mock test bundles & PYQ series for ${preferredExam}.`
        : "Structured exam-oriented test series bundles with rank analysis.",
      cta: "Explore Series",
      path: "/student/test-series",
      icon: Layers,
      iconBg: "bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300",
      borderHover: "hover:border-purple-300 dark:hover:border-purple-700",
      ctaColor: "text-purple-600 dark:text-purple-400",
    },
    {
      title: "Bilingual Study Notes",
      badge: loaded ? `${counts.notes} chapters • EN / हिंदी` : "EN / हिंदी",
      description: preferredExam
        ? `Chapter-wise notes for ${preferredExam} in English & हिंदी.`
        : "Read exam-focused PDF notes in English and हिंदी.",
      cta: "Open Notes",
      path: "/student/study-materials",
      icon: BookOpen,
      iconBg: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300",
      borderHover: "hover:border-emerald-300 dark:hover:border-emerald-700",
      ctaColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Daily Current Affairs",
      badge: loaded ? `${counts.currentAffairs} updates` : "Daily Quiz",
      description: counts.latestHeadline
        ? `Latest: ${counts.latestHeadline}`
        : "Daily bilingual news digest with 1-tap practice quizzes.",
      cta: "Read & Quiz",
      path: "/student/current-affairs",
      icon: Newspaper,
      iconBg: "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300",
      borderHover: "hover:border-orange-300 dark:hover:border-orange-700",
      ctaColor: "text-orange-600 dark:text-orange-400",
    },
  ];

  return (
    <section className="space-y-4">
      {/* TARGET EXAM READINESS BANNER */}
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/90 via-white to-orange-50/70 p-5 shadow-xs dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white shadow-xs">
                <Target size={13} />
                {preferredExam ? `Target Exam: ${preferredExam}` : "Set Your Target Exam"}
              </span>
              <button
                type="button"
                onClick={() => navigate("/student/profile")}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                <Settings2 size={12} />
                {preferredExam ? "Change Exam" : "Select Exam Now"}
              </button>
            </div>

            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              {preferredExam ? (
                <>
                  Your <span className="text-indigo-600 dark:text-indigo-400">{examLabel}</span> Preparation Hub
                </>
              ) : (
                "Personalize Your Exam Preparation Hub"
              )}
            </h2>

            <p className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
              <Sparkles size={14} className="shrink-0 text-orange-500" />
              {preferredExam
                ? readinessTip
                : "Choose your target exam (SSC, Railway, Bihar Police, Daroga, BPSC) in Profile to unlock tailored mocks & notes."}
            </p>
          </div>

          {/* Cutoff Readiness Meter */}
          <div className="w-full shrink-0 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-700 dark:bg-slate-950 lg:w-64">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <GraduationCap size={14} className="text-indigo-600" />
                Cutoff Readiness
              </span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {avgScore.toFixed(1)}% / 75%
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  avgScore >= 75
                    ? "bg-emerald-500"
                    : avgScore >= 50
                      ? "bg-indigo-600"
                      : "bg-orange-500"
                }`}
                style={{ width: `${Math.min(100, (avgScore / 75) * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              Based on your average score across {stats?.completedExams ?? 0}{" "}
              completed exam{(stats?.completedExams ?? 0) === 1 ? "" : "s"}.
            </p>
          </div>
        </div>
      </div>

      {/* 4 EXAM-PERSONALIZED LIVE CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => navigate(card.path)}
              className={`group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 ${card.borderHover}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className={`rounded-xl p-2.5 ${card.iconBg}`}>
                    <Icon size={20} />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {card.badge}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {card.title}
                </h3>

                <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {card.description}
                </p>
              </div>

              <div
                className={`mt-4 inline-flex items-center gap-1 text-xs font-bold ${card.ctaColor}`}
              >
                {card.cta}
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default ExamPrepHub;
