import { useMemo, useState } from "react";
import {
  Zap,
  Clock,
  Brain,
  Target,
  ChevronDown,
  ChevronUp,
  Sparkles,
  CheckCircle2,
  XCircle,
  BookOpen,
  Info,
  Languages,
  TrendingUp,
  Eye,
  RotateCcw,
} from "lucide-react";

const formatDuration = (seconds = 0) => {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
};

const TAG_META = {
  silly: {
    label: "Silly Mistake (< 8s)",
    short: "Jaldbaazi",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-800",
  },
  time_sink: {
    label: "Time Sink (90s+)",
    short: "Time Waste",
    badgeClass:
      "border-rose-200 bg-rose-50 text-rose-800",
  },
  changed_mind: {
    label: "Option Badla",
    short: "First-Instinct Error",
    badgeClass:
      "border-violet-200 bg-violet-50 text-violet-800",
  },
  concept_gap: {
    label: "Concept Gap",
    short: "Concept",
    badgeClass:
      "border-sky-200 bg-sky-50 text-sky-800",
  },
  skipped: {
    label: "Skipped",
    short: "Chhoda Hua",
    badgeClass:
      "border-slate-200 bg-slate-100 text-slate-700",
  },
};

function LossRadarSection({
  lossRadar,
  obtainedMarks = 0,
  totalMarks = 0,
  onFullReview,
  onOpenRevisionHub,
}) {
  const [activeFilter, setActiveFilter] = useState(null);
  const [showLuckyGuesses, setShowLuckyGuesses] = useState(false);
  const [expandedExplanations, setExpandedExplanations] = useState({});
  const [lang, setLang] = useState("en");

  const summary = lossRadar?.summary || {};
  const flaggedQuestions = useMemo(
    () => (Array.isArray(lossRadar?.flaggedQuestions) ? lossRadar.flaggedQuestions : []),
    [lossRadar]
  );

  const hasHindiContent = useMemo(
    () => flaggedQuestions.some((q) => Boolean(q.questionHindi?.trim())),
    [flaggedQuestions]
  );

  const filteredQuestions = useMemo(() => {
    if (!activeFilter) return [];
    if (activeFilter === "all") return flaggedQuestions;
    if (activeFilter === "wrong") {
      return flaggedQuestions.filter((q) => q.status === "wrong");
    }
    return flaggedQuestions.filter(
      (q) => Array.isArray(q.tags) && q.tags.includes(activeFilter)
    );
  }, [activeFilter, flaggedQuestions]);

  if (!lossRadar) return null;

  const silly = summary.sillyMistakes || { count: 0, marksLost: 0 };
  const timeSink = summary.timeSinks || {
    count: 0,
    marksLost: 0,
    totalWastedSec: 0,
  };
  const changedMind = summary.changedMind || { count: 0, marksLost: 0 };
  const conceptGap = summary.conceptGaps || { count: 0, marksLost: 0 };
  const skipped = summary.skipped || { count: 0, marksLost: 0 };

  const totalMarksLost = Number(summary.totalMarksLost || 0);
  const recoverableMarks = Number(summary.recoverableMarks || 0);
  const projectedScore = Number(summary.projectedScore ?? obtainedMarks);
  const projectedPercentage = Number(summary.projectedPercentage ?? 0);

  const sillyThreshold = lossRadar?.thresholds?.sillySec ?? 8;
  const timeSinkThreshold = lossRadar?.thresholds?.timeSinkSec ?? 90;

  const toggleFilter = (key) => {
    setActiveFilter((prev) => (prev === key ? null : key));
  };

  const toggleExplanation = (qId) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  // Perfect score state
  if (flaggedQuestions.length === 0) {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
              <CheckCircle2 size={24} />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-800">
                <Sparkles size={13} /> Why You Lost Marks Radar
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                100% Clean Attempt — Zero Marks Lost!
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Is test mein aapne ek bhi Silly Mistake ya Time Sink nahi kiya. Shandaar accuracy!
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Breakdown segments for visual proportional bar
  const barSegments = [
    {
      key: "silly",
      label: "Silly Mistakes",
      marks: silly.marksLost,
      count: silly.count,
      color: "bg-amber-500 hover:bg-amber-600",
      dot: "bg-amber-500",
    },
    {
      key: "time_sink",
      label: "Time Sinks",
      marks: timeSink.marksLost,
      count: timeSink.count,
      color: "bg-rose-500 hover:bg-rose-600",
      dot: "bg-rose-500",
    },
    {
      key: "changed_mind",
      label: "Option Badla",
      marks: changedMind.marksLost,
      count: changedMind.count,
      color: "bg-violet-500 hover:bg-violet-600",
      dot: "bg-violet-500",
    },
    {
      key: "concept_gap",
      label: "Concept Gaps",
      marks: conceptGap.marksLost,
      count: conceptGap.count,
      color: "bg-sky-500 hover:bg-sky-600",
      dot: "bg-sky-500",
    },
    {
      key: "skipped",
      label: "Skipped",
      marks: skipped.marksLost,
      count: skipped.count,
      color: "bg-slate-400 hover:bg-slate-500",
      dot: "bg-slate-400",
    },
  ].filter((seg) => seg.count > 0);

  const segmentSum =
    barSegments.reduce((acc, seg) => acc + Math.max(seg.marks, 0.01), 0) || 1;

  const radarCards = [
    {
      key: "silly",
      title: "Silly Mistakes",
      subtitle: `Jaldbaazi (< ${sillyThreshold} sec)`,
      count: silly.count,
      marksLost: silly.marksLost,
      helper:
        silly.count > 0
          ? `Bina dhyan se padhe ${sillyThreshold}s se kam mein galat tick kiya`
          : "Jaldbaazi mein koi galti nahi hui",
      icon: Zap,
      ringActive: "ring-2 ring-amber-500 border-amber-400 bg-amber-50/70",
      cardIdle:
        "border-amber-200/80 bg-gradient-to-br from-amber-50/60 to-white hover:border-amber-300",
      iconBg: "bg-amber-500 text-white",
      countColor: "text-amber-700",
      pillBg: "bg-amber-100 text-amber-800",
      btnActive: "bg-amber-600 text-white",
      btnIdle: "bg-white text-amber-700 border border-amber-200 hover:bg-amber-50",
    },
    {
      key: "time_sink",
      title: "Time Sinks",
      subtitle: `Time Waste (${timeSinkThreshold}s+)`,
      count: timeSink.count,
      marksLost: timeSink.marksLost,
      helper:
        timeSink.count > 0
          ? `${formatDuration(timeSink.totalWastedSec)} lagaye aur phir bhi marks kate`
          : "Kisi bhi galat sawal par 90s+ waste nahi hua",
      icon: Clock,
      ringActive: "ring-2 ring-rose-500 border-rose-400 bg-rose-50/70",
      cardIdle:
        "border-rose-200/80 bg-gradient-to-br from-rose-50/60 to-white hover:border-rose-300",
      iconBg: "bg-rose-500 text-white",
      countColor: "text-rose-700",
      pillBg: "bg-rose-100 text-rose-800",
      btnActive: "bg-rose-600 text-white",
      btnIdle: "bg-white text-rose-700 border border-rose-200 hover:bg-rose-50",
    },
    {
      key: "changed_mind",
      title: "First-Instinct Alert",
      subtitle: "Option Badal Kar Galat",
      count: changedMind.count,
      marksLost: changedMind.marksLost,
      helper:
        changedMind.count > 0
          ? "Pehle sahi option lagaya tha, baad mein badal kar galat kiya"
          : "Pehla sahi option badal kar koi galti nahi ki",
      icon: Brain,
      ringActive: "ring-2 ring-violet-500 border-violet-400 bg-violet-50/70",
      cardIdle:
        "border-violet-200/80 bg-gradient-to-br from-violet-50/60 to-white hover:border-violet-300",
      iconBg: "bg-violet-600 text-white",
      countColor: "text-violet-700",
      pillBg: "bg-violet-100 text-violet-800",
      btnActive: "bg-violet-600 text-white",
      btnIdle:
        "bg-white text-violet-700 border border-violet-200 hover:bg-violet-50",
    },
  ];

  const filterTabs = [
    { key: "all", label: "All Lost Marks", count: flaggedQuestions.length },
    { key: "silly", label: `Silly (< ${sillyThreshold}s)`, count: silly.count },
    {
      key: "time_sink",
      label: `Time Sinks (${timeSinkThreshold}s+)`,
      count: timeSink.count,
    },
    { key: "changed_mind", label: "Option Badla", count: changedMind.count },
    { key: "concept_gap", label: "Concept Gap", count: conceptGap.count },
    { key: "skipped", label: "Skipped", count: skipped.count },
  ].filter((t) => t.key === "all" || t.count > 0);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header + What-If Score Recovery Banner */}
      <div className="border-b border-slate-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-200">
              <Target size={14} />
              Why You Lost Marks Radar
            </div>
            <h2 className="mt-3 text-xl font-bold tracking-tight text-white sm:text-2xl">
              {lossRadar.insightHeadline}
            </h2>
            {lossRadar.hasTimingData && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1">
                  Avg time on Correct:{" "}
                  <strong className="text-emerald-300">
                    {formatDuration(summary.avgTimeCorrectSec)}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1">
                  Avg time on Wrong:{" "}
                  <strong className="text-rose-300">
                    {formatDuration(summary.avgTimeWrongSec)}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Interactive Score Recovery Card */}
          <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:min-w-[240px]">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
              <TrendingUp size={14} />
              Avoidable Score Boost
            </div>
            {recoverableMarks > 0 ? (
              <>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-white">
                    {projectedScore}/{totalMarks}
                  </span>
                  <span className="rounded-md bg-emerald-500/25 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    +{recoverableMarks} marks
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Projected:{" "}
                  <strong className="text-white">
                    {projectedPercentage.toFixed(1)}%
                  </strong>{" "}
                  (agar avoidable errors na hote)
                </p>
              </>
            ) : (
              <>
                <div className="mt-2 text-2xl font-bold text-white">
                  -{totalMarksLost} Marks Lost
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Neeche cards par click karke sawal dekhein
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-6 sm:p-7">
        {/* Legacy attempt notice if no timing data */}
        {!lossRadar.hasTimingData && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/80 p-4 text-sm text-blue-900">
            <Info size={18} className="mt-0.5 shrink-0 text-blue-600" />
            <div>
              <p className="font-semibold">
                Smart Timer & Option-Change Tracking Ab Activate Ho Gaya Hai!
              </p>
              <p className="mt-0.5 text-xs text-blue-700">
                Yeh purana test tha jisme per-question timer saved nahi tha. Aap abhi bhi neeche{" "}
                <strong>All Lost Marks ({flaggedQuestions.length})</strong> par click karke saare galat aur skipped sawal dekh sakte hain — aur aapke agle test se Silly Mistakes, Time Sinks aur Option Badla automatically dikhenge.
              </p>
            </div>
          </div>
        )}

        {/* 3 Interactive Radar Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {radarCards.map((card) => {
            const Icon = card.icon;
            const isActive = activeFilter === card.key;
            return (
              <div
                key={card.key}
                role="button"
                tabIndex={0}
                onClick={() => toggleFilter(card.key)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleFilter(card.key);
                  }
                }}
                className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-5 text-left transition-all duration-200 ${
                  isActive ? card.ringActive : card.cardIdle
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105 ${card.iconBg}`}
                    >
                      <Icon size={20} />
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${card.pillBg}`}
                    >
                      -{card.marksLost} marks
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-4xl font-extrabold tracking-tight ${card.countColor}`}
                      >
                        {card.count}
                      </span>
                      <span className="text-sm font-semibold text-slate-800">
                        {card.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                      {card.subtitle}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {card.helper}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60">
                  <span
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      isActive ? card.btnActive : card.btnIdle
                    }`}
                  >
                    {isActive ? (
                      <>
                        Hide Questions <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        See These Questions ({card.count}){" "}
                        <ChevronDown size={14} />
                      </>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Tukka Detector & Personal Guessing ROI Card */}
        {lossRadar?.guessAnalytics?.totalGuesses > 0 ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50 p-5 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-800">
                  🎯 Tukka Detector • Guessing ROI
                </span>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {lossRadar.guessAnalytics.verdict}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-center">
                  <p className="text-[11px] font-medium text-slate-500">50-50 Guesses</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {lossRadar.guessAnalytics.totalGuesses}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-center">
                  <p className="text-[11px] font-medium text-emerald-700">Lucky Correct</p>
                  <p className="text-lg font-extrabold text-emerald-700">
                    {lossRadar.guessAnalytics.luckyCorrectCount} (+{lossRadar.guessAnalytics.luckyMarksGained})
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-center">
                  <p className="text-[11px] font-medium text-rose-700">Wrong Guesses</p>
                  <p className="text-lg font-extrabold text-rose-700">
                    {lossRadar.guessAnalytics.wrongGuessCount} (-{lossRadar.guessAnalytics.guessNegativeMarksLost})
                  </p>
                </div>
                <div
                  className={`rounded-xl border px-3.5 py-2 text-center ${
                    lossRadar.guessAnalytics.netGuessRoi >= 0
                      ? "border-emerald-300 bg-emerald-600 text-white"
                      : "border-rose-300 bg-rose-600 text-white"
                  }`}
                >
                  <p className="text-[11px] font-medium opacity-90">Net ROI</p>
                  <p className="text-lg font-extrabold">
                    {lossRadar.guessAnalytics.netGuessRoi >= 0 ? "+" : ""}
                    {lossRadar.guessAnalytics.netGuessRoi}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/70 pt-3 text-xs text-slate-600">
              <span>
                Real Confirmed Score (without lucky guesses):{" "}
                <strong className="text-slate-900">
                  {lossRadar.guessAnalytics.confirmedScore}/{totalMarks}
                </strong>
              </span>

              {lossRadar.guessAnalytics.luckyGuessQuestions?.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowLuckyGuesses((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white transition hover:bg-amber-700"
                >
                  {showLuckyGuesses
                    ? "Hide Lucky Guesses"
                    : `Inspect ${lossRadar.guessAnalytics.luckyGuessQuestions.length} Lucky Guesses`}
                  {showLuckyGuesses ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              )}
            </div>

            {showLuckyGuesses &&
              lossRadar.guessAnalytics.luckyGuessQuestions?.length > 0 && (
                <div className="mt-3 space-y-2.5">
                  {lossRadar.guessAnalytics.luckyGuessQuestions.map((lq) => (
                    <div
                      key={lq.questionId}
                      className="rounded-xl border border-amber-200 bg-white p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          Q{lq.questionNumber} • {lq.subject}
                          {lq.chapter ? ` (${lq.chapter})` : ""}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800">
                          Lucky Right (+{lq.marksAwarded})
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-slate-800">
                        {lang === "hi" && lq.questionHindi ? lq.questionHindi : lq.question}
                      </p>
                      <p className="mt-1 text-emerald-700 font-semibold">
                        Correct Option: {lq.correctAnswer}
                      </p>
                      {(lq.explanation || lq.explanationHindi) && (
                        <p className="mt-1.5 rounded-lg bg-slate-50 p-2 text-slate-600">
                          {lang === "hi" && lq.explanationHindi
                            ? lq.explanationHindi
                            : lq.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-dashed border-amber-200 bg-amber-50/40 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-800">
                🎯 Tukka Detector • Guessing ROI
              </span>
              <p className="text-xs font-medium text-slate-600">
                Is test mein koi question <span className="font-semibold text-amber-800">&quot;50-50 Guess&quot;</span> mark nahi hua. Agle test mein doubtful sawalon par <span className="font-semibold text-amber-800">🟡 50-50 Guess</span> tap karein!
              </p>
            </div>
          </div>
        )}

        {/* Interactive Loss Breakdown Bar */}
        {barSegments.length > 0 && (
          <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Marks Lost Breakdown (Click Any Bar Segment to Inspect)
              </p>
              <button
                type="button"
                onClick={() => toggleFilter("all")}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
              >
                {activeFilter === "all"
                  ? "Hide All Questions"
                  : `Inspect All ${flaggedQuestions.length} Questions →`}
              </button>
            </div>

            <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
              {barSegments.map((seg) => {
                const widthPct = Math.max(
                  6,
                  (Math.max(seg.marks, 0.01) / segmentSum) * 100
                );
                const isSelected = activeFilter === seg.key;
                return (
                  <button
                    key={seg.key}
                    type="button"
                    title={`${seg.label}: ${seg.count} Qs (-${seg.marks} marks)`}
                    onClick={() => toggleFilter(seg.key)}
                    style={{ width: `${widthPct}%` }}
                    className={`h-full transition-all duration-200 ${seg.color} ${
                      isSelected ? "opacity-100 ring-2 ring-slate-900" : "opacity-90"
                    }`}
                  />
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap gap-3">
              {barSegments.map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => toggleFilter(seg.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    activeFilter === seg.key
                      ? "bg-slate-900 text-white"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${seg.dot}`} />
                  <span>{seg.label}:</span>
                  <strong>{seg.count}</strong>
                  <span className="opacity-75">(-{seg.marks})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Question Inspector Drawer */}
        {activeFilter && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
            <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveFilter(tab.key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      activeFilter === tab.key
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {hasHindiContent && (
                  <button
                    type="button"
                    onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Languages size={14} />
                    {lang === "en" ? "हिन्दी में देखें" : "View in English"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveFilter(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2
                  size={32}
                  className="mx-auto text-emerald-500"
                />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  Is category mein koi galat sawal nahi hai!
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Kisi aur category par click karke baaki sawal check karein.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {filteredQuestions.map((q) => {
                  const showHindi = lang === "hi" && Boolean(q.questionHindi?.trim());
                  const qText = showHindi ? q.questionHindi : q.question;
                  const expText =
                    showHindi && q.explanationHindi?.trim()
                      ? q.explanationHindi
                      : q.explanation;
                  const isExpOpen = Boolean(expandedExplanations[q.questionId]);
                  const isChangedMind = q.tags?.includes("changed_mind");

                  return (
                    <div
                      key={q.questionId}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                    >
                      {/* Top Meta Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-7 items-center rounded-lg bg-slate-900 px-2.5 text-xs font-bold text-white">
                            Q{q.questionNumber}
                          </span>
                          {q.subject && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {q.subject}
                            </span>
                          )}
                          {q.chapter && (
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                              {q.chapter}
                            </span>
                          )}
                          {(q.tags || []).map((t) => {
                            const meta = TAG_META[t];
                            if (!meta) return null;
                            return (
                              <span
                                key={t}
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          {q.timeSpent > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                              <Clock size={12} />
                              {formatDuration(q.timeSpent)}
                            </span>
                          )}
                          <span className="rounded-md bg-red-50 px-2 py-1 font-bold text-red-700">
                            -{q.marksLost} marks
                          </span>
                        </div>
                      </div>

                      {/* First-Instinct Callout */}
                      {isChangedMind && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-900">
                          <RotateCcw size={14} className="shrink-0 text-violet-600" />
                          <span>
                            Aapne pehle <strong>Option {q.initialSelectedAnswer} (Sahi)</strong> choose kiya tha, phir badal kar{" "}
                            <strong>Option {q.selectedAnswer} (Galat)</strong> kar diya!
                          </span>
                        </div>
                      )}

                      {/* Question Text */}
                      <p className="mt-3 text-sm font-semibold leading-relaxed text-slate-900 sm:text-base">
                        {qText}
                      </p>

                      {/* Options Grid */}
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(q.options || []).map((opt) => {
                          const isCorrectOpt = opt.value === q.correctAnswer;
                          const isUserOpt = opt.value === q.selectedAnswer;
                          const optLabel =
                            showHindi && opt.textHindi?.trim()
                              ? opt.textHindi
                              : opt.text;

                          let optStyle =
                            "border-slate-200 bg-slate-50/50 text-slate-700";
                          if (isCorrectOpt) {
                            optStyle =
                              "border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold";
                          } else if (isUserOpt && !isCorrectOpt) {
                            optStyle =
                              "border-red-300 bg-red-50 text-red-900 font-semibold";
                          }

                          return (
                            <div
                              key={opt.value}
                              className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs sm:text-sm ${optStyle}`}
                            >
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  isCorrectOpt
                                    ? "bg-emerald-600 text-white"
                                    : isUserOpt
                                      ? "bg-red-600 text-white"
                                      : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {opt.value}
                              </span>
                              <span className="flex-1">{optLabel}</span>
                              {isCorrectOpt && (
                                <CheckCircle2
                                  size={16}
                                  className="mt-0.5 shrink-0 text-emerald-600"
                                />
                              )}
                              {isUserOpt && !isCorrectOpt && (
                                <XCircle
                                  size={16}
                                  className="mt-0.5 shrink-0 text-red-600"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Footer Row: Explanation toggle */}
                      {expText && (
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => toggleExplanation(q.questionId)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            <BookOpen size={14} />
                            {isExpOpen ? "Hide Explanation" : "Show Explanation"}
                            {isExpOpen ? (
                              <ChevronUp size={14} />
                            ) : (
                              <ChevronDown size={14} />
                            )}
                          </button>

                          {isExpOpen && (
                            <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs leading-relaxed text-slate-800 sm:text-sm">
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

            {/* Quick Action Footer */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <p className="text-xs text-slate-600">
                Yeh saare galat sawal aapke <strong>Revision Hub (Mistake Notebook)</strong> mein bhi auto-save ho chuke hain.
              </p>
              <div className="flex flex-wrap gap-2">
                {onOpenRevisionHub && (
                  <button
                    type="button"
                    onClick={onOpenRevisionHub}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <BookOpen size={14} />
                    Practice in Revision Hub
                  </button>
                )}
                {onFullReview && (
                  <button
                    type="button"
                    onClick={onFullReview}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    <Eye size={14} />
                    Open Full Review
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default LossRadarSection;
