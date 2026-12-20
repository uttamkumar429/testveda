import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import BrandLogo from "../components/common/BrandLogo";

const EXAM_TAGS = [
  "Class 10th & 12th Board",
  "Bihar Daroga (BPSSC SI)",
  "SSC CGL / CHSL / GD",
  "Railway NTPC & Group D",
  "Banking & Teaching",
];

const PLATFORM_PILLARS = [
  {
    icon: Globe,
    title: "Bilingual CBT Mock Tests",
    description:
      "Switch smoothly between Hindi & English with real exam timer, question palette, and negative marking.",
    accent: "bg-blue-50 text-blue-600 ring-blue-100",
  },
  {
    icon: FileText,
    title: "Interactive PYQs & Notes",
    description:
      "Solve Previous Year Questions as live quizzes or download clean PDF papers and chapter notes.",
    accent: "bg-amber-50 text-amber-600 ring-amber-100",
  },
  {
    icon: Award,
    title: "Instant Rank & Analysis",
    description:
      "Get immediate scores, accuracy, live leaderboard rank, and step-by-step explanations after every test.",
    accent: "bg-emerald-50 text-emerald-600 ring-emerald-100",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Cheat Exam Mode",
    description:
      "Fullscreen lock, tab-switch alerts, and fair automated evaluation built for serious students & coaching.",
    accent: "bg-indigo-50 text-indigo-600 ring-indigo-100",
  },
];

const STEPS = [
  {
    step: "01",
    icon: Target,
    title: "Pick Your Target Exam",
    description:
      "Sign up in 30 seconds and choose your exam (Board, Bihar Daroga, SSC, Railway) to personalize your portal.",
  },
  {
    step: "02",
    icon: Layers,
    title: "Attempt Tests & PYQ Quizzes",
    description:
      "Practice timed CBT mock tests, chapter tests, and interactive bilingual PYQs in real exam conditions.",
  },
  {
    step: "03",
    icon: Trophy,
    title: "Track Rank & Improve",
    description:
      "Review weak topics, detailed solutions, accuracy, and rank progression from your student dashboard.",
  },
];

const DEMO_QUESTION = {
  en: {
    q: "Volt (V) is equal to which of the following?",
    options: [
      { key: "A", text: "C / J" },
      { key: "B", text: "J / C" },
      { key: "C", text: "J / A" },
      { key: "D", text: "A / J" },
    ],
    explanation: "Electric potential V = Work (W) / Charge (Q) = Joule / Coulomb (J/C).",
  },
  hi: {
    q: "वोल्ट (V) निम्नलिखित में से किसके बराबर होता है?",
    options: [
      { key: "A", text: "C / J" },
      { key: "B", text: "J / C" },
      { key: "C", text: "J / A" },
      { key: "D", text: "A / J" },
    ],
    explanation: "विद्युत विभव V = कार्य (W) / आवेश (Q) = जूल / कूलम्ब (J/C) होता है।",
  },
  correct: "B",
};

function LandingPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [demoLang, setDemoLang] = useState("hi");
  const [demoChoice, setDemoChoice] = useState(null);

  const dashboardPath =
    user?.role === "admin" || user?.role === "superAdmin"
      ? "/admin/dashboard"
      : "/student/dashboard";

  const activeDemo = DEMO_QUESTION[demoLang];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Compact Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center">
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#exams" className="transition hover:text-blue-600">
              Exams
            </a>
            <a href="#features" className="transition hover:text-blue-600">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-blue-600">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {isAuthenticated && user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Go to Dashboard
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Register Free
                  <ArrowRight size={15} className="hidden sm:inline" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Split Hero Section — Tight & Clear Above the Fold */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/50">
        <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy & CTA */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow-2xs">
                <Sparkles size={13} />
                Bilingual CBT Mock Tests • Interactive PYQs • Live Rank
              </span>

              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Practice Like Real Exams.{" "}
                <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Track Every Rank.
                </span>
              </h1>

              <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                TestVeda is an all-in-one online exam prep platform where
                students practice Hindi &amp; English mock tests, solve Previous
                Year Questions as quizzes, read PDF notes, and see instant rank
                &amp; solutions.
              </p>

              {/* CTA Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {isAuthenticated && user ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
                  >
                    Open My Dashboard
                    <ArrowRight size={17} />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
                    >
                      Start Practicing Free
                      <ArrowRight size={17} />
                    </Link>
                    <Link
                      to="/login"
                      className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>

              {/* Compact Trust & Exam Tags */}
              <div id="exams" className="mt-6 border-t border-slate-200/70 pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <GraduationCap size={14} className="text-blue-600" />
                  Built for Popular Board &amp; Govt Exams
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {EXAM_TAGS.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Interactive Live CBT Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-blue-900/5 sm:p-5">
                {/* Preview Top Bar */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-slate-800">
                      Try Live CBT Preview
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                      <Clock size={12} /> 29:45
                    </span>
                    <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setDemoLang("hi")}
                        className={`rounded px-1.5 py-0.5 transition ${
                          demoLang === "hi"
                            ? "bg-white text-blue-700 shadow-2xs"
                            : "text-slate-500"
                        }`}
                      >
                        हिंदी
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoLang("en")}
                        className={`rounded px-1.5 py-0.5 transition ${
                          demoLang === "en"
                            ? "bg-white text-blue-700 shadow-2xs"
                            : "text-slate-500"
                        }`}
                      >
                        EN
                      </button>
                    </div>
                  </div>
                </div>

                {/* Question */}
                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>Q1 • Class 10th Science PYQ</span>
                    <span className="text-emerald-600">+1 Mark • No Negative</span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold leading-snug text-slate-900">
                    {activeDemo.q}
                  </p>
                </div>

                {/* Clickable Demo Options */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {activeDemo.options.map((opt) => {
                    const isPicked = demoChoice === opt.key;
                    const isRight = opt.key === DEMO_QUESTION.correct;
                    let cls =
                      "border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-400 hover:bg-blue-50/50";
                    if (demoChoice) {
                      if (isRight) {
                        cls =
                          "border-emerald-500 bg-emerald-50 text-emerald-900 font-bold";
                      } else if (isPicked) {
                        cls = "border-red-400 bg-red-50 text-red-900";
                      } else {
                        cls = "border-slate-200 bg-slate-50/40 text-slate-400";
                      }
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDemoChoice(opt.key)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${cls}`}
                      >
                        <span>
                          <span className="mr-1.5 font-bold">{opt.key}.</span>
                          {opt.text}
                        </span>
                        {demoChoice && isRight && (
                          <CheckCircle2 size={14} className="text-emerald-600" />
                        )}
                        {demoChoice && isPicked && !isRight && (
                          <XCircle size={14} className="text-red-500" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Feedback or Hint */}
                {demoChoice ? (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-slate-700">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-800">
                        {demoChoice === DEMO_QUESTION.correct
                          ? "Correct! +1 Mark"
                          : `Correct Answer: (${DEMO_QUESTION.correct})`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDemoChoice(null)}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Try Again
                      </button>
                    </div>
                    <p className="mt-1 leading-snug">{activeDemo.explanation}</p>
                  </div>
                ) : (
                  <p className="mt-3 text-center text-[11px] font-medium text-slate-400">
                    Click any option above to test instant solution &amp; scoring
                  </p>
                )}

                {/* Mini Palette Strip */}
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <span
                        key={num}
                        className={`flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                          num === 1 && demoChoice
                            ? demoChoice === DEMO_QUESTION.correct
                              ? "bg-emerald-500 text-white"
                              : "bg-red-500 text-white"
                            : num === 1
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {num}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
                    <BookOpen size={12} /> Instant Rank &amp; PDFs
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact 4-Column Features Grid */}
      <section id="features" className="bg-slate-50/70 py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Why TestVeda
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                Everything You Need in One Exam Portal
              </h2>
            </div>
            <p className="max-w-md text-xs text-slate-500 sm:text-right sm:text-sm">
              Mock tests, interactive PYQs, study notes, and instant rank
              tracking — zero distractions.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${item.accent}`}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compact Horizontal 3-Step Flow */}
      <section id="how-it-works" className="py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
              How It Works
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Start Your First Test in 3 Quick Steps
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-blue-700">
                      STEP {item.step}
                    </span>
                    <Icon size={18} className="text-slate-400" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Compact Horizontal Bottom CTA */}
      <section className="px-4 pb-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 px-6 py-7 text-white shadow-lg sm:flex-row sm:items-center sm:px-8">
          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">
              Ready to Test Your Exam Preparation?
            </h2>
            <p className="mt-1 text-xs text-blue-100 sm:text-sm">
              Join TestVeda to attempt bilingual mock tests, PYQ quizzes, and
              track your rank live.
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-wrap gap-2.5 sm:w-auto">
            <Link
              to={isAuthenticated && user ? dashboardPath : "/register"}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50 sm:flex-initial"
            >
              {isAuthenticated && user ? "Open Dashboard" : "Create Free Account"}
              <ArrowRight size={15} />
            </Link>
            {!isAuthenticated && (
              <Link
                to="/login"
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 sm:flex-initial"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Compact Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-sm">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-blue-600">
              Login
            </Link>
            <Link to="/register" className="hover:text-blue-600">
              Register
            </Link>
            <Link to="/forgot-password" className="hover:text-blue-600">
              Forgot Password
            </Link>
          </div>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} TestVeda. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
