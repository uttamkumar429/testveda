import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  Globe,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: Globe,
    title: "Bilingual CBT Interface",
    description:
      "Switch smoothly between English and Hindi during mock tests with an intuitive question palette and review markers.",
    accent: "bg-blue-50 text-blue-600",
  },
  {
    icon: Award,
    title: "Instant Rank & Percentile",
    description:
      "Get immediate scores with accurate negative marking, per-question timing, detailed solutions, and live student rankings.",
    accent: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Cheat Exam Security",
    description:
      "Built-in tab-switch warnings, fullscreen exam mode, and copy/right-click protection for fair online assessments.",
    accent: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: BookOpen,
    title: "Study Materials & PYQs",
    description:
      "Access chapter-wise PDF notes and Previous Year Questions directly inside the student portal without leaving the app.",
    accent: "bg-amber-50 text-amber-600",
  },
  {
    icon: FileSpreadsheet,
    title: "Bulk Excel Question Import",
    description:
      "Coaching admins can upload dozens of bilingual questions in seconds using a formatted Excel template.",
    accent: "bg-purple-50 text-purple-600",
  },
  {
    icon: Smartphone,
    title: "Mobile & Desktop Ready",
    description:
      "Designed to work smoothly on smartphones, tablets, and laptops so students can practice anywhere.",
    accent: "bg-rose-50 text-rose-600",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Create Your Account",
    description:
      "Register in under a minute with OTP verification and access your personalized student dashboard.",
  },
  {
    step: "02",
    title: "Attempt Live Mock Tests",
    description:
      "Take timed CBT exams in English or Hindi with real exam rules, timer countdown, and negative marking.",
  },
  {
    step: "03",
    title: "Review Solutions & Rank",
    description:
      "Check your score, rank, percentile, and step-by-step explanations to improve faster every attempt.",
  },
];

function LandingPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  const dashboardPath =
    user?.role === "admin" || user?.role === "superAdmin"
      ? "/admin/dashboard"
      : "/student/dashboard";

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <Zap size={18} />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              TestVeda
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-blue-600">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-blue-600">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {isAuthenticated && user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Go to Dashboard
                <ArrowRight size={16} />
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
                  Register
                  <ArrowRight size={15} className="hidden sm:inline" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700 sm:text-sm">
              <Sparkles size={14} />
              Online CBT Exam & Learning Platform
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Practice Like Real Exams.{" "}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Track Every Rank.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              Attempt bilingual (English & Hindi) computer-based tests with
              accurate negative marking, anti-cheat exam protection, instant
              rank & percentile analytics, PYQs, and study materials — all in
              one place.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {isAuthenticated && user ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 sm:w-auto sm:text-base"
                >
                  Open My Dashboard
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 sm:w-auto sm:text-base"
                  >
                    Start Practicing Free
                    <ArrowRight size={18} />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 sm:w-auto sm:text-base"
                  >
                    Login to Account
                  </Link>
                </>
              )}
            </div>

            {/* Trust Strip */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-slate-500 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={15} className="text-emerald-600" />
                English & Hindi Support
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Timer size={15} className="text-blue-600" />
                Real CBT Timer & Palette
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-indigo-600" />
                Tab-Switch Protection
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-slate-100 bg-slate-50/70 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Everything Students & Coaching Institutes Need
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Built for serious mock test preparation, transparent results, and
              effortless test management.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:shadow-md"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Start Your First Test in 3 Simple Steps
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  STEP {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 px-6 py-10 text-center text-white shadow-lg sm:px-10 sm:py-14">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Ready to Level Up Your Exam Preparation?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-blue-100 sm:text-base">
            Join TestVeda today to attempt live bilingual mock tests and track
            your rank after every exam.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to={isAuthenticated && user ? dashboardPath : "/register"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50 sm:w-auto"
            >
              {isAuthenticated && user ? "Open Dashboard" : "Create Free Account"}
              <ArrowRight size={16} />
            </Link>
            {!isAuthenticated && (
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
              >
                Already Have an Account? Login
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Zap size={16} className="text-blue-600" />
            <span>TestVeda</span>
          </div>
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
