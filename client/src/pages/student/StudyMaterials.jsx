import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Crown,
  FileText,
  GraduationCap,
  Lock,
  Search,
  Settings2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import studyMaterialService from "../../services/studyMaterialService";

const SUBJECT_ACCENTS = [
  "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300",
  "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300",
  "bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300",
  "bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300",
  "bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300",
  "bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300",
];

function StudyMaterials() {
  const navigate = useNavigate();

  const [materials, setMaterials] = useState([]);
  const [preferredExam, setPreferredExam] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeSubject, setActiveSubject] = useState("ALL");
  const [collapsedSubjects, setCollapsedSubjects] = useState({});

  const loadMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await studyMaterialService.getMaterials({
        page: 1,
        limit: 150,
        search: search.trim(),
      });

      const data = response?.data?.data;
      setPreferredExam(data?.preferredExam || "");
      setMaterials(Array.isArray(data?.materials) ? data.materials : []);
    } catch (requestError) {
      console.error("Study materials load failed:", requestError);
      setError(
        requestError?.response?.data?.message ||
          "Unable to load study materials."
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMaterials();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, loadMaterials]);

  // Group notes by subject
  const subjectGroups = useMemo(() => {
    const map = new Map();
    for (const item of materials) {
      const subj = String(item.subject || "General Notes").trim();
      if (!map.has(subj)) {
        map.set(subj, []);
      }
      map.get(subj).push(item);
    }
    return Array.from(map.entries()).map(([subjectName, items]) => ({
      subjectName,
      items,
    }));
  }, [materials]);

  const subjectNames = useMemo(
    () => subjectGroups.map((g) => g.subjectName),
    [subjectGroups]
  );

  const visibleGroups = useMemo(() => {
    if (activeSubject === "ALL") return subjectGroups;
    return subjectGroups.filter((g) => g.subjectName === activeSubject);
  }, [subjectGroups, activeSubject]);

  const toggleSubject = (subjectName) => {
    setCollapsedSubjects((prev) => ({
      ...prev,
      [subjectName]: !prev[subjectName],
    }));
  };

  const handleOpen = (material, lang = "") => {
    if (!material?._id) return;

    if (material.isPaid && !material.accessAllowed) {
      toast.error("Premium access is required to open this note.");
      navigate("/student/subscription");
      return;
    }

    const query = lang ? `?lang=${lang}` : "";
    navigate(`/student/study-materials/${material._id}${query}`);
  };

  return (
    <div className="space-y-6">
      {/* HERO / EXAM IDENTITY BANNER */}
      <div className="rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50/80 via-white to-blue-50/60 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-orange-600 shadow-xs dark:border-orange-900/40 dark:bg-slate-950 dark:text-orange-400">
              <GraduationCap size={15} />
              {preferredExam ? `Target Exam: ${preferredExam}` : "Exam Preference Not Set"}
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Study <span className="text-orange-500">Notes</span>
            </h1>

            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              {preferredExam
                ? `Chapter-wise concepts, formulas & exam notes tailored for ${preferredExam} — in English and Hindi.`
                : "Set your Target Exam in Profile to unlock exam-specific chapter notes in English and Hindi."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center shadow-xs dark:border-slate-700 dark:bg-slate-950">
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">
                {subjectGroups.length}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Subjects
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center shadow-xs dark:border-slate-700 dark:bg-slate-950">
              <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {materials.length}
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Chapters
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
            >
              <Settings2 size={14} />
              Change Exam
            </button>
          </div>
        </div>
      </div>

      {/* SEARCH & SUBJECT FILTER BAR */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search chapter, subject or topic..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:ring-orange-900/30"
          />
        </div>

        {subjectNames.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubject("ALL")}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                activeSubject === "ALL"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              All Subjects ({materials.length})
            </button>
            {subjectNames.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setActiveSubject(subj)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  activeSubject === subj
                    ? "bg-orange-500 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-orange-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* ERROR */}
      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <h2 className="text-lg font-semibold text-red-700 dark:text-red-400">
            Unable to load study materials
          </h2>
          <p className="mt-2 text-sm text-red-600 dark:text-red-300">{error}</p>
          <button
            type="button"
            onClick={loadMaterials}
            className="mt-5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      ) : null}

      {/* LOADING */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : null}

      {/* EMPTY STATE */}
      {!loading && !error && visibleGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <BookOpen size={42} className="mx-auto text-slate-400" />
          <h2 className="mt-4 text-xl font-bold text-slate-800 dark:text-white">
            {preferredExam
              ? `No notes uploaded yet for ${preferredExam}`
              : "No study notes found"}
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {preferredExam
              ? "Notes for your selected exam will appear here as soon as your teacher uploads them."
              : "Select your Target Exam in Profile to see exam-specific notes."}
          </p>
          {!preferredExam ? (
            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              <GraduationCap size={16} />
              Select Exam Preference
            </button>
          ) : null}
        </div>
      ) : null}

      {/* SUBJECT-WISE ACCORDION CHAPTER LIST (TrickySSC Style) */}
      {!loading && visibleGroups.length > 0 ? (
        <div className="space-y-5">
          {visibleGroups.map((group, groupIndex) => {
            const isCollapsed = Boolean(collapsedSubjects[group.subjectName]);
            const accentClass =
              SUBJECT_ACCENTS[groupIndex % SUBJECT_ACCENTS.length];

            return (
              <section
                key={group.subjectName}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                {/* SUBJECT HEADER */}
                <button
                  type="button"
                  onClick={() => toggleSubject(group.subjectName)}
                  className="flex w-full items-center justify-between gap-4 bg-orange-50/60 px-5 py-4 text-left transition hover:bg-orange-50 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <div className={`rounded-xl p-2.5 ${accentClass}`}>
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {group.subjectName}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "chapter" : "chapters"}
                    </span>
                    <span className="text-slate-400">
                      {isCollapsed ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronUp size={18} />
                      )}
                    </span>
                  </div>
                </button>

                {/* CHAPTER ROWS */}
                {!isCollapsed ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {group.items.map((material) => {
                      const isLocked =
                        material.isPaid && !material.accessAllowed;
                      const hasEn = material.hasEnglish ?? true;
                      const hasHi = Boolean(material.hasHindi);

                      return (
                        <div
                          key={material._id}
                          className="flex flex-col gap-3 px-5 py-4 transition hover:bg-emerald-50/40 dark:hover:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between"
                        >
                          {/* LEFT: CHAPTER TITLE + META */}
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="mt-0.5 shrink-0 rounded-lg bg-slate-100 p-2 text-emerald-600 dark:bg-slate-800 dark:text-emerald-400">
                              <FileText size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                                  {material.chapter || material.title}
                                </h3>
                                {material.isPaid ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                    <Crown size={10} />
                                    Premium
                                  </span>
                                ) : null}
                              </div>
                              {material.chapter &&
                              material.title &&
                              material.title !== material.chapter ? (
                                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                                  {material.title}
                                </p>
                              ) : null}
                              {material.description ? (
                                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                                  {material.description}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          {/* RIGHT: ENGLISH / हिंदी PILL BUTTONS */}
                          <div className="flex shrink-0 items-center gap-2 pl-10 sm:pl-0">
                            {isLocked ? (
                              <button
                                type="button"
                                onClick={() => handleOpen(material)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600"
                              >
                                <Lock size={13} />
                                Unlock
                              </button>
                            ) : (
                              <>
                                {hasEn ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpen(material, "en")}
                                    className="rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95"
                                  >
                                    English
                                  </button>
                                ) : null}
                                {hasHi ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpen(material, "hi")}
                                    className="rounded-full border border-orange-400 bg-white px-4 py-1.5 text-xs font-bold text-orange-600 transition hover:bg-orange-500 hover:text-white active:scale-95 dark:bg-slate-900 dark:text-orange-400 dark:hover:bg-orange-500 dark:hover:text-white"
                                  >
                                    हिंदी
                                  </button>
                                ) : null}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default StudyMaterials;
