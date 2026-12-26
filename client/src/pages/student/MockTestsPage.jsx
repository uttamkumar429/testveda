import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  FileCheck2,
  Search,
  Clock,
  BookOpen,
  Award,
  Lock,
  PlayCircle,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  Crown,
} from "lucide-react";

import { fetchAvailableExams } from "../../redux/studentExam/examThunk";
import { fetchProfile } from "../../redux/studentProfile/profileThunk";
import {
  BSEB_STREAM_OPTIONS,
  detectBsebStreamTag,
  getSavedBsebStream,
  isClass12Board,
  matchesBsebStream,
  saveBsebStream,
} from "../../utils/bsebStream";
import {
  selectAvailableExams,
  selectExamLoading,
} from "../../redux/studentExam/examSelectors";
import paymentService from "../../services/paymentService";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay checkout."));
    document.body.appendChild(script);
  });

const LENGTH_TABS = [
  { id: "ALL", label: "All Mocks" },
  { id: "FULL_LENGTH", label: "Full Length" },
  { id: "HALF_LENGTH", label: "Half Length" },
  { id: "SECTIONAL", label: "Sectional" },
];

const MOCK_TYPE_META = {
  FULL_LENGTH: {
    label: "Full Length",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  HALF_LENGTH: {
    label: "Half Length",
    cls: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  SECTIONAL: {
    label: "Sectional",
    cls: "bg-purple-50 text-purple-700 border-purple-200",
  },
  GENERAL: {
    label: "Practice Mock",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
  },
};


const ALLOWED_MOCK_TYPES = new Set(["FULL_LENGTH", "HALF_LENGTH", "SECTIONAL"]);

const SUBJECT_DISPLAY_ORDER = [
  "Mathematics",
  "Hindi",
  "Sanskrit",
  "Social Science",
  "Science",
  "English",
];

const normalizeSubjectName = (raw = "") => {
  const s = String(raw || "").trim();
  const low = s.toLowerCase();
  if (low === "math" || low === "maths" || low === "mathematics") {
    return "Mathematics";
  }
  return s;
};

const isMixedExam = (exam = {}) => {
  const mt = String(exam.mockType || "FULL_LENGTH").toUpperCase();
  if (!ALLOWED_MOCK_TYPES.has(mt)) return true;
  const subj = String(exam.subject || "").toLowerCase();
  const title = String(exam.title || "").toLowerCase();
  return subj.startsWith("mixed") || /mix(ed)?\s*test/.test(title);
};

function MockTestsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const exams = useSelector(selectAvailableExams) || [];
  const profile = useSelector((state) => state.studentProfile?.profile);
  const loading = useSelector(selectExamLoading);

  const [lengthFilter, setLengthFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedStream, setSelectedStream] = useState(() => getSavedBsebStream());
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [paymentExamId, setPaymentExamId] = useState(null);

  useEffect(() => {
    dispatch(fetchAvailableExams());
    if (!profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, profile]);

  const preferredExam = profile?.preferredExam || "";
  const showStreamFilter = isClass12Board(preferredExam);

  const handleStreamChange = (val) => {
    setSelectedStream(val);
    setSelectedSubject("All");
    saveBsebStream(val);
  };

  // Paid tests live exclusively in Test Series; Mock Tests shows FREE mocks only.
  const freeMocks = useMemo(
    () =>
      exams.filter((exam) => {
        if (exam.isPaid || exam.inTestSeries) return false;
        if (isMixedExam(exam)) return false;
        if (showStreamFilter) {
          return matchesBsebStream(
            selectedStream,
            exam.subject,
            exam.title,
            exam.description
          );
        }
        return true;
      }),
    [exams, showStreamFilter, selectedStream]
  );

  const subjectOptions = useMemo(() => {
    const uniq = new Set();
    freeMocks.forEach((e) => {
      const s = normalizeSubjectName(e.subject);
      if (s) uniq.add(s);
    });
    return Array.from(uniq).sort((a, b) => {
      const ia = SUBJECT_DISPLAY_ORDER.indexOf(a);
      const ib = SUBJECT_DISPLAY_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [freeMocks]);

  const subjectScopedMocks = useMemo(() => {
    if (selectedSubject === "All") return freeMocks;
    return freeMocks.filter(
      (exam) => normalizeSubjectName(exam.subject) === selectedSubject
    );
  }, [freeMocks, selectedSubject]);

  const counts = useMemo(() => {
    const c = {
      ALL: subjectScopedMocks.length,
      FULL_LENGTH: 0,
      HALF_LENGTH: 0,
      SECTIONAL: 0,
    };
    subjectScopedMocks.forEach((e) => {
      const mt = e.mockType || "FULL_LENGTH";
      if (mt in c) c[mt] += 1;
    });
    return c;
  }, [subjectScopedMocks]);

  const filteredMocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjectScopedMocks.filter((exam) => {
      const mt = exam.mockType || "FULL_LENGTH";
      if (lengthFilter !== "ALL" && mt !== lengthFilter) return false;
      if (q) {
        const hay = `${exam.title} ${exam.subject} ${exam.targetExam || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subjectScopedMocks, lengthFilter, search]);

  const handleStartOrUnlock = async (exam) => {
    if (!exam?._id) return;

    if (!exam.isPaid || exam.isPurchased) {
      if (exam.status !== "ACTIVE") {
        toast.info(
          exam.status === "UPCOMING"
            ? "This mock test is scheduled for a future time."
            : "This mock test window has ended."
        );
        return;
      }
      navigate("/student/exam/instructions", { state: { exam } });
      return;
    }

    if (paymentExamId) return;

    try {
      setPaymentExamId(exam._id);
      const response = await paymentService.createOrder(exam._id);
      const data = response?.data;

      if (data?.alreadyPaid) {
        navigate("/student/exam/instructions", {
          state: { exam: { ...exam, isPurchased: true } },
        });
        return;
      }

      if (data?.mock) {
        await paymentService.verify({
          snapshotId: exam._id,
          razorpay_order_id: data.orderId,
          razorpay_payment_id: `mock_payment_${Date.now()}`,
          razorpay_signature: "mock_signature",
        });
        toast.success("Payment successful! Mock test unlocked.");
        dispatch(fetchAvailableExams());
        navigate("/student/exam/instructions", {
          state: { exam: { ...exam, isPurchased: true } },
        });
        return;
      }

      if (!data?.keyId || !data?.orderId) {
        throw new Error("Payment order could not be created.");
      }

      await loadRazorpay();

      await new Promise((resolve, reject) => {
        const checkout = new window.Razorpay({
          key: data.keyId,
          amount: data.amount,
          currency: data.currency || "INR",
          name: "TestVeda",
          description: exam.title,
          order_id: data.orderId,
          handler: async (paymentResponse) => {
            try {
              await paymentService.verify({
                snapshotId: exam._id,
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              });
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: {
            ondismiss: () => reject(new Error("Payment was cancelled.")),
          },
          theme: { color: "#2563eb" },
        });
        checkout.on("payment.failed", () =>
          reject(new Error("Payment failed. Please try again."))
        );
        checkout.open();
      });

      toast.success("Payment successful! Mock test unlocked.");
      dispatch(fetchAvailableExams());
      navigate("/student/exam/instructions", {
        state: { exam: { ...exam, isPurchased: true } },
      });
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Payment could not be completed."
      );
    } finally {
      setPaymentExamId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 p-6 text-white shadow-sm sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
              <FileCheck2 size={14} />
              <span>Full Length &amp; Half Length Mock Tests</span>
            </div>
            <h1 className="text-2xl font-bold sm:text-3xl">Mock Tests</h1>
            <p className="max-w-xl text-sm text-blue-100 sm:text-base">
              Practice 100% free exam-oriented Full Length, Half Length and Sectional mock tests — or explore exclusive paid bundles in Test Series.
            </p>
          </div>

          <div className="w-full max-w-md">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SSC CGL, Railway, Bihar Police, Full Mock..."
                className="w-full rounded-xl border-0 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 shadow-sm outline-none focus:ring-2 focus:ring-white/60"
              />
            </div>
          </div>
        </div>

        {/* Length Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {LENGTH_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLengthFilter(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                lengthFilter === tab.id
                  ? "bg-white text-blue-700 shadow-xs"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  lengthFilter === tab.id
                    ? "bg-blue-100 text-blue-700"
                    : "bg-white/20 text-white"
                }`}
              >
                {counts[tab.id] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Row: Free Badge + Target Exam + Subject-Wise Tabs */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              100% Free Mock Tests
            </span>
          </div>

        <div className="flex flex-wrap items-center gap-2">
          {preferredExam ? (
            <>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <Sparkles size={12} /> {preferredExam}
              </span>
              {showStreamFilter && (
                <select
                  value={selectedStream}
                  onChange={(e) => handleStreamChange(e.target.value)}
                  aria-label="Select 12th Board Stream"
                  className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 outline-none focus:ring-2 focus:ring-indigo-400"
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
                className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                Change Exam
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate("/student/profile")}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
            >
              Set Exam Preference
            </button>
          )}
          </div>
        </div>

        {subjectOptions.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Subject:
            </span>
            {["All", ...subjectOptions].map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedSubject === subj
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {subj === "All" ? "All Subjects" : subj}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mock Tests Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : filteredMocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <FileCheck2 size={40} className="mx-auto text-slate-300" />
          <h3 className="mt-3 text-base font-semibold text-slate-800">
            {preferredExam
              ? `No mock tests available for ${preferredExam} yet`
              : "Set your Exam Preference first"}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {preferredExam
              ? `Only mock tests for ${preferredExam} are shown here. Try clearing filters or check back soon.`
              : "Select your target exam in Profile to see exam-specific mock tests."}
          </p>
          <button
            type="button"
            onClick={() => navigate("/student/profile")}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            {preferredExam ? "Change Exam Preference" : "Set Exam Preference"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredMocks.map((exam) => {
            const mtMeta =
              MOCK_TYPE_META[exam.mockType || "FULL_LENGTH"] ||
              MOCK_TYPE_META.FULL_LENGTH;
            const isLocked = exam.isPaid && !exam.isPurchased;
            const isBusy = paymentExamId === exam._id;

            return (
              <div
                key={exam._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${mtMeta.cls}`}
                      >
                        {mtMeta.label}
                      </span>
                      {exam.targetExam && (
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                          {exam.targetExam}
                        </span>
                      )}
                      {showStreamFilter && (() => {
                        const sTag = detectBsebStreamTag(
                          exam.subject,
                          exam.title,
                          exam.description
                        );
                        if (sTag === "All") return null;
                        return (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {sTag === "Common" ? "All Streams" : sTag}
                          </span>
                        );
                      })()}
                    </div>

                    {!exam.isPaid ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        FREE
                      </span>
                    ) : exam.isPurchased ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 size={11} /> UNLOCKED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        <Crown size={11} /> ₹{exam.price}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 line-clamp-2">
                    {exam.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{exam.subject}</p>

                  {/* Stats */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                    <div>
                      <p className="flex items-center justify-center gap-1 font-bold text-slate-800">
                        <BookOpen size={12} className="text-blue-600" />
                        {exam.totalQuestions || 0}
                      </p>
                      <p className="text-[10px] text-slate-500">Questions</p>
                    </div>
                    <div>
                      <p className="flex items-center justify-center gap-1 font-bold text-slate-800">
                        <Award size={12} className="text-indigo-600" />
                        {exam.totalMarks || 0}
                      </p>
                      <p className="text-[10px] text-slate-500">Marks</p>
                    </div>
                    <div>
                      <p className="flex items-center justify-center gap-1 font-bold text-slate-800">
                        <Clock size={12} className="text-cyan-600" />
                        {exam.duration || 0}m
                      </p>
                      <p className="text-[10px] text-slate-500">Duration</p>
                    </div>
                  </div>
                </div>

                {/* Action Button */}
                <div className="mt-5">
                  {exam.status === "UPCOMING" ? (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-700">
                      <CalendarClock size={14} />
                      <span>
                        Starts{" "}
                        {new Date(exam.startTime).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                  ) : exam.status === "EXPIRED" ? (
                    <div className="rounded-xl bg-slate-100 px-4 py-2.5 text-center text-xs font-semibold text-slate-500">
                      Test Window Ended
                    </div>
                  ) : isLocked ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStartOrUnlock(exam)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-600 disabled:opacity-60"
                    >
                      <Lock size={15} />
                      <span>
                        {isBusy ? "Processing..." : `Unlock Mock (₹${exam.price})`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartOrUnlock(exam)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
                    >
                      <PlayCircle size={16} />
                      <span>Start Mock Test</span>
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

export default MockTestsPage;
