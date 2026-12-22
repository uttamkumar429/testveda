import { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Flame,
  GraduationCap,
  Target,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

const BOARD_EXAM_REGEX =
  /bihar\s*board|class\s*10|class\s*12|matric|inter|10th|12th|cbse|icse|board/i;

const SSC_HIGH_CUTOFF_REGEX = /ssc\s*(cgl|chsl|mts|cpo)/i;
const PCS_BANK_REGEX = /bpsc|upsc|pcs|bank|ibps|sbi|rbi/i;

const CATEGORY_ORDER = ["UR", "OBC", "EWS", "SC", "ST"];

const BOARD_DIVISIONS = [
  {
    key: "TOPPER",
    label: "Topper Zone",
    minPct: 85,
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
    barColor: "bg-amber-500",
    headline: "ðŸ† Bihar Board Topper Zone!",
  },
  {
    key: "DISTINCTION",
    label: "Distinction",
    minPct: 75,
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    barColor: "bg-indigo-600",
    headline: "ðŸŒŸ Distinction Confirmed!",
  },
  {
    key: "FIRST",
    label: "1st Division",
    minPct: 60,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    barColor: "bg-emerald-600",
    headline: "ðŸŽ‰ 1st Division Confirmed!",
  },
  {
    key: "SECOND",
    label: "2nd Division",
    minPct: 45,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    barColor: "bg-blue-600",
    headline: "ðŸ“˜ 2nd Division",
  },
  {
    key: "THIRD",
    label: "3rd Division",
    minPct: 30,
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    barColor: "bg-orange-500",
    headline: "ðŸ“ 3rd Division (Pass)",
  },
  {
    key: "FAIL_RISK",
    label: "Needs Improvement",
    minPct: 0,
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    barColor: "bg-rose-500",
    headline: "âš ï¸ Below Pass Mark (Fail Risk)",
  },
];

const BOARD_MILESTONES = [
  { label: "Pass", pct: 30 },
  { label: "1st Div", pct: 60 },
  { label: "Distinction", pct: 75 },
  { label: "Topper", pct: 85 },
];

const round2 = (num) => Math.round((Number(num) || 0) * 100) / 100;

function getGovtCutoffPercentages(examHint = "") {
  if (SSC_HIGH_CUTOFF_REGEX.test(examHint)) {
    return { UR: 75, OBC: 70, EWS: 68, SC: 62, ST: 56 };
  }
  if (PCS_BANK_REGEX.test(examHint)) {
    return { UR: 68, OBC: 64, EWS: 63, SC: 57, ST: 52 };
  }
  // Railway Group D / NTPC / SSC GD / Bihar Police / General Govt default
  return { UR: 70, OBC: 65, EWS: 64, SC: 58, ST: 52 };
}

function CutoffDivisionCard({
  examTitle = "",
  targetExam = "",
  obtainedMarks = 0,
  totalMarks = 0,
  percentage = 0,
  lossRadar = null,
}) {
  const [selectedCategory, setSelectedCategory] = useState(() => {
    try {
      const saved = localStorage.getItem("AbhyasVeda_cutoff_category");
      return CATEGORY_ORDER.includes(saved) ? saved : "OBC";
    } catch {
      return "OBC";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("AbhyasVeda_cutoff_category", selectedCategory);
    } catch {
      // ignore storage errors
    }
  }, [selectedCategory]);

  const safeTotal = Math.max(Number(totalMarks) || 0, 1);
  const safeObtained = Number(obtainedMarks) || 0;
  const safePct = Number.isFinite(Number(percentage))
    ? Number(percentage)
    : round2((safeObtained / safeTotal) * 100);

  const clampedPct = Math.max(0, Math.min(100, safePct));

  const projectedMarks = useMemo(() => {
    const boost = Number(lossRadar?.avoidableScoreBoost || 0);
    if (boost > safeObtained) {
      return Math.min(safeTotal, round2(boost));
    }
    return null;
  }, [lossRadar, safeObtained, safeTotal]);

  const projectedPct = projectedMarks
    ? Math.max(0, Math.min(100, round2((projectedMarks / safeTotal) * 100)))
    : null;

  const combinedExamHint = `${targetExam || ""} ${examTitle || ""}`.trim();
  const isBoardExam = BOARD_EXAM_REGEX.test(combinedExamHint);

  // =====================================================
  // MODE A: BIHAR BOARD / SCHOOL BOARD DIVISION METER
  // =====================================================
  if (isBoardExam) {
    const currentDivision =
      BOARD_DIVISIONS.find((d) => safePct >= d.minPct) ||
      BOARD_DIVISIONS[BOARD_DIVISIONS.length - 1];

    const nextMilestone = [...BOARD_MILESTONES].find((m) => safePct < m.pct);
    const marksToNext = nextMilestone
      ? round2((nextMilestone.pct / 100) * safeTotal - safeObtained)
      : 0;
    const pctToNext = nextMilestone ? round2(nextMilestone.pct - safePct) : 0;

    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700">
              <GraduationCap className="h-3.5 w-3.5" />
              Bihar Board Division Meter
            </span>
            <h3 className="mt-2 text-lg font-extrabold text-slate-900">
              {currentDivision.headline}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              {nextMilestone ? (
                <>
                  <span className="font-semibold text-slate-900">
                    {nextMilestone.label} ({nextMilestone.pct}%)
                  </span>{" "}
                  ke liye sirf{" "}
                  <span className="font-bold text-indigo-700">
                    {marksToNext > 0 ? `${marksToNext} marks` : `${pctToNext}%`}
                  </span>{" "}
                  aur chahiye.
                </>
              ) : (
                "Shandaar performance! Aap Bihar Board Topper Zone (85%+) mein hain â€” isi accuracy ko maintain karein."
              )}
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 self-start rounded-2xl border px-4 py-2.5 text-sm font-bold sm:self-center ${currentDivision.badgeClass}`}
          >
            <Award className="h-4 w-4" />
            <span>
              {currentDivision.label} â€¢ {round2(safePct)}%
            </span>
          </div>
        </div>

        {/* Visual Division Progress Bar */}
        <div className="mt-6">
          <div className="relative h-4 w-full overflow-hidden rounded-full bg-slate-100">
            {/* Subtle milestone tick lines */}
            {BOARD_MILESTONES.map((m) => (
              <div
                key={m.label}
                style={{ left: `${m.pct}%` }}
                className="absolute top-0 bottom-0 z-10 w-0.5 bg-white/90"
              />
            ))}

            {/* Projected potential boost ghost bar */}
            {projectedPct && projectedPct > clampedPct && (
              <div
                style={{ width: `${projectedPct}%` }}
                className="absolute top-0 bottom-0 left-0 rounded-full bg-emerald-200/80 transition-all duration-500"
              />
            )}

            {/* Actual student score bar */}
            <div
              style={{ width: `${clampedPct}%` }}
              className={`relative z-10 h-full rounded-full transition-all duration-500 ${currentDivision.barColor}`}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>0%</span>
            <span>Pass 30%</span>
            <span>1st Div 60%</span>
            <span>Distinction 75%</span>
            <span>Topper 85%+</span>
          </div>
        </div>

        {/* Milestone Cards */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BOARD_MILESTONES.map((m) => {
            const targetMarks = round2((m.pct / 100) * safeTotal);
            const achieved = safePct >= m.pct;
            const gap = round2(targetMarks - safeObtained);

            return (
              <div
                key={m.label}
                className={`rounded-2xl border p-3.5 transition ${
                  achieved
                    ? "border-emerald-200 bg-emerald-50/70"
                    : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">
                    {m.label} ({m.pct}%)
                  </span>
                  {achieved ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Target className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </div>
                <p className="mt-1 text-base font-extrabold text-slate-900">
                  {targetMarks}/{safeTotal}
                </p>
                <p
                  className={`mt-0.5 text-[11px] font-semibold ${
                    achieved ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  {achieved ? "Achieved âœ“" : `${gap} marks away`}
                </p>
              </div>
            );
          })}
        </div>

        {projectedMarks && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <TrendingUp className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Avoidable mistakes bacha kar aapka score{" "}
              <strong>
                {projectedMarks}/{safeTotal} ({projectedPct}%)
              </strong>{" "}
              pahunch sakta tha!
            </span>
          </div>
        )}
      </section>
    );
  }

  // =====================================================
  // MODE B: GOVT EXAM CUTOFF PREDICTOR (UR/OBC/EWS/SC/ST)
  // =====================================================
  const cutoffPcts = getGovtCutoffPercentages(combinedExamHint);
  const selectedCutoffPct = cutoffPcts[selectedCategory] || 65;
  const selectedCutoffMarks = round2((selectedCutoffPct / 100) * safeTotal);
  const diffFromCutoff = round2(safeObtained - selectedCutoffMarks);
  const isQualified = diffFromCutoff >= 0;
  const isBorderline = !isQualified && Math.abs(safePct - selectedCutoffPct) <= 5;

  const statusConfig = isQualified
    ? {
        badge: `âœ… Likely Qualified (${selectedCategory})`,
        badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
        barColor: "bg-emerald-600",
        icon: CheckCircle2,
      }
    : isBorderline
      ? {
          badge: `ðŸ”¥ Borderline â€¢ Very Close (${selectedCategory})`,
          badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
          barColor: "bg-amber-500",
          icon: Flame,
        }
      : {
          badge: `âš ï¸ Below ${selectedCategory} Cutoff`,
          badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
          barColor: "bg-rose-500",
          icon: AlertTriangle,
        };

  const StatusIcon = statusConfig.icon;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header + Category Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-700">
            <Target className="h-3.5 w-3.5" />
            Expected Cutoff Predictor
            {targetExam ? ` â€¢ ${targetExam}` : ""}
          </span>

          <h3 className="mt-2 text-lg font-extrabold text-slate-900">
            {isQualified ? (
              <>
                Aap {selectedCategory} Cutoff ({selectedCutoffMarks}/{safeTotal}) se{" "}
                <span className="text-emerald-700">+{diffFromCutoff} marks aage</span> hain!
              </>
            ) : (
              <>
                Aap {selectedCategory} Cutoff ({selectedCutoffMarks}/{safeTotal}) se{" "}
                <span className="text-rose-600">
                  {Math.abs(diffFromCutoff)} marks peeche
                </span>{" "}
                hain
              </>
            )}
          </h3>

          <p className="mt-1 text-sm text-slate-600">
            {isQualified
              ? "Safe zone mein hain! Negative marking control rakhein taaki final merit list mein rank aur upar jaye."
              : projectedMarks && projectedMarks >= selectedCutoffMarks
                ? `Sirf avoidable mistakes bachane se aapka score ${projectedMarks}/${safeTotal} hota â€” aap ${selectedCategory} cutoff clear kar lete!`
                : projectedMarks
                  ? `Agar avoidable mistakes na hoti, toh aapka score ${projectedMarks}/${safeTotal} hota (${round2(
                      selectedCutoffMarks - projectedMarks
                    )} marks closer to cutoff).`
                  : "Concept gaps aur negative marking kam karke agle mock mein cutoff cross karein."}
          </p>
        </div>

        {/* Category Pills */}
        <div className="flex flex-col items-start gap-2 sm:items-end shrink-0">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {CATEGORY_ORDER.map((cat) => {
              const active = cat === selectedCategory;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-900"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusConfig.badgeClass}`}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {statusConfig.badge}
          </span>
        </div>
      </div>

      {/* Visual Cutoff Comparison Bar */}
      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>
            Your Score:{" "}
            <strong className="text-slate-900">
              {round2(safeObtained)}/{safeTotal} ({round2(safePct)}%)
            </strong>
          </span>
          <span>
            {selectedCategory} Cutoff:{" "}
            <strong className="text-slate-900">
              {selectedCutoffMarks}/{safeTotal} ({selectedCutoffPct}%)
            </strong>
          </span>
        </div>

        <div className="relative h-4 w-full rounded-full bg-slate-100">
          {/* Projected potential score bar */}
          {projectedPct && projectedPct > clampedPct && (
            <div
              style={{ width: `${projectedPct}%` }}
              className="absolute top-0 bottom-0 left-0 rounded-full bg-emerald-200/80 transition-all duration-500"
              title={`Potential Score: ${projectedMarks}/${safeTotal}`}
            />
          )}

          {/* Student actual score bar */}
          <div
            style={{ width: `${clampedPct}%` }}
            className={`relative z-10 h-full rounded-full transition-all duration-500 ${statusConfig.barColor}`}
          />

          {/* Cutoff Vertical Marker Pin */}
          <div
            style={{ left: `${selectedCutoffPct}%` }}
            className="absolute -top-1.5 -bottom-1.5 z-20 w-1 -translate-x-1/2 rounded-full bg-slate-900 shadow-xs"
            title={`${selectedCategory} Cutoff: ${selectedCutoffMarks}/${safeTotal}`}
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>0</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-900" />
              {selectedCategory} Cutoff Line ({selectedCutoffMarks})
            </span>
            {projectedMarks && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-300" />
                Potential Score ({projectedMarks})
              </span>
            )}
          </div>
          <span>{safeTotal}</span>
        </div>
      </div>

      {/* All 5 Categories Quick Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {CATEGORY_ORDER.map((cat) => {
          const catPct = cutoffPcts[cat];
          const catMarks = round2((catPct / 100) * safeTotal);
          const gap = round2(safeObtained - catMarks);
          const cleared = gap >= 0;
          const isSelected = cat === selectedCategory;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-2xl border p-3 text-left transition ${
                isSelected
                  ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                  : cleared
                    ? "border-emerald-200 bg-emerald-50/60 text-slate-900 hover:border-emerald-300"
                    : "border-slate-200 bg-slate-50/70 text-slate-900 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    isSelected ? "text-slate-200" : "text-slate-600"
                  }`}
                >
                  {cat}
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    isSelected
                      ? cleared
                        ? "text-emerald-300"
                        : "text-rose-300"
                      : cleared
                        ? "text-emerald-700"
                        : "text-rose-600"
                  }`}
                >
                  {cleared ? `+${gap}` : gap}
                </span>
              </div>
              <p className="mt-1 text-sm font-extrabold">
                {catMarks}/{safeTotal}
              </p>
              <p
                className={`text-[10px] ${
                  isSelected ? "text-slate-300" : "text-slate-500"
                }`}
              >
                {catPct}% benchmark
              </p>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[11px] text-slate-400">
        * Estimated category benchmark based on past exam trends; official cutoffs may vary by shift and difficulty.
      </p>
    </section>
  );
}

export default CutoffDivisionCard;

