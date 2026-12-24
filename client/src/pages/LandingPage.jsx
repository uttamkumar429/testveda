import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import BrandLogo from "../components/common/BrandLogo";
import RankPeFooter from "../components/common/RankPeFooter";

const EXAM_TAGS = [
  "Class 10th & 12th Board",
  "Bihar Daroga (BPSSC SI)",
  "SSC CGL / CHSL / GD",
  "Railway NTPC & Group D",
  "Banking & Teaching",
];

const HERO_MODULES = [
  {
    icon: Timer,
    title: "Real CBT Mock Tests",
    meta: "Timed • Hindi & English • Negative Marking",
    tone: "bg-blue-500/15 text-blue-300 border-blue-400/20",
  },
  {
    icon: FileText,
    title: "Interactive PYQ Quizzes",
    meta: "Attempt as Quiz or Download Official PDFs",
    tone: "bg-amber-500/15 text-amber-300 border-amber-400/20",
  },
  {
    icon: BookOpen,
    title: "Notes & Current Affairs",
    meta: "Curated Strictly for Your Selected Exam",
    tone: "bg-emerald-500/15 text-emerald-300 border-emerald-400/20",
  },
  {
    icon: BarChart3,
    title: "Instant Rank & Analytics",
    meta: "Live Leaderboard • Accuracy • Solutions",
    tone: "bg-purple-500/15 text-purple-300 border-purple-400/20",
  },
];

const PLATFORM_PILLARS = [
  {
    icon: Globe,
    title: "Bilingual CBT Interface",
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
      "Sign up in 30 seconds and choose your target exam so your dashboard shows only relevant tests & notes.",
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

const PRICING_PLANS = [
  {
    name: "Free Forever",
    badge: "₹0",
    subtitle: "Core exam practice for every student",
    points: [
      "Chapter-wise practice tests & PYQs",
      "Daily Current Affairs & free study notes",
      "Instant score, solutions & leaderboard",
    ],
    cta: "Start Free",
    highlight: false,
  },
  {
    name: "Board Exam Pass",
    badge: "₹99 / 6M • ₹149 / 1Y",
    subtitle: "Class 10th & 12th Board full access",
    points: [
      "All premium Board Mock Tests & Test Series",
      "Bilingual Hindi & English model papers",
      "One-time UPI payment • Zero auto-debit",
    ],
    cta: "Unlock Board Pass",
    highlight: true,
  },
  {
    name: "Govt Exam Pass",
    badge: "₹199 / 6M • ₹299 / 1Y",
    subtitle: "SSC, Railway, Bihar Daroga & Banking",
    points: [
      "All premium Govt Mock Tests & Test Series",
      "Full CBT negative-marking exam sets",
      "One-time UPI payment • Zero auto-debit",
    ],
    cta: "Unlock Govt Pass",
    highlight: false,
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
            <a href="#pricing" className="transition hover:text-blue-600">
              Pricing
            </a>
            <a href="#how-it-works" className="transition hover:text-blue-600">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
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
          </div>
        </div>
      </header>

      {/* Split Hero Section — Tight, Universal & Exam-Agnostic */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-br from-blue-50/75 via-white to-indigo-50/60">
        <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy & CTA */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow-2xs">
                <Sparkles size={13} />
                All-in-One Online Exam &amp; Prep Platform
              </span>

              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                Practice Like Real Exams.{" "}
                <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Track Every Rank.
                </span>
              </h1>

              {/* High-impact standout value statement */}
              <p className="mt-4 max-w-xl text-base font-semibold leading-relaxed tracking-tight text-slate-700 sm:text-lg">
                <span className="text-blue-700">Mock tests</span>,{" "}
                <span className="text-indigo-700">interactive PYQs</span>,{" "}
                <span className="text-slate-900">study notes</span>, and{" "}
                <span className="text-emerald-700">instant rank tracking</span>{" "}
                — <span className="underline decoration-blue-400 decoration-2 underline-offset-4">zero distractions</span>.
              </p>

              {/* CTA Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {isAuthenticated && user ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
                  >
                    Go to Dashboard
                    <ArrowRight size={17} />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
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

              {/* Compact Target Exam Tags */}
              <div id="exams" className="mt-6 border-t border-slate-200/70 pt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <GraduationCap size={14} className="text-blue-600" />
                  Tailored for Board &amp; Competitive Exams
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

            {/* Right Sleek Exam-Agnostic Platform Showcase Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-5 text-white shadow-xl shadow-blue-900/15">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-blue-300">
                      Inside RankPe Portal
                    </p>
                    <h2 className="text-base font-extrabold tracking-tight text-white">
                      Your Complete Exam Workspace
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
                    <CheckCircle2 size={12} /> Hindi + EN
                  </span>
                </div>

                {/* 4 Core Capabilities Stack */}
                <div className="mt-4 space-y-2.5">
                  {HERO_MODULES.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <div
                        key={mod.title}
                        className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 transition hover:bg-white/[0.08]"
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${mod.tone}`}
                        >
                          <Icon size={17} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white">
                            {mod.title}
                          </p>
                          <p className="truncate text-xs text-slate-300">
                            {mod.meta}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Highlight Strip */}
                <div className="mt-4 flex items-center justify-between rounded-xl bg-blue-600/20 px-3.5 py-2.5 text-xs ring-1 ring-blue-400/25">
                  <span className="font-semibold text-blue-100">
                    Personalized to your target exam
                  </span>
                  <span className="font-extrabold text-white">100% Focused</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact 4-Column Features Grid */}
      <section id="features" className="bg-slate-50/70 py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Why Students Choose RankPe
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Everything You Need in One Smart Exam Portal
            </h2>
            <p className="mt-2.5 text-sm font-semibold tracking-tight text-slate-600 sm:text-base">
              Real exam feel, instant solutions, and clean progress tracking —{" "}
              <span className="text-blue-700">built to boost your rank faster.</span>
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      {/* Compact Transparent One-Time Pricing Section */}
      <section id="pricing" className="border-y border-slate-100 bg-white py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Simple One-Time Pricing
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Start Free — Upgrade Only When You Want Full Mock Series
            </h2>
            <p className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm">
              100% one-time UPI / card payments via Razorpay. No monthly subscription or auto-debit.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  plan.highlight
                    ? "border-blue-500 bg-blue-50/40 shadow-sm"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{plan.name}</h3>
                    <span className="rounded-lg bg-blue-600/10 px-2.5 py-1 text-xs font-extrabold text-blue-700">
                      {plan.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{plan.subtitle}</p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700 sm:text-sm">
                    {plan.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={isAuthenticated && user ? "/student/subscription" : "/register"}
                  className={`mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                    plan.highlight
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {plan.cta}
                  <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compact Horizontal 3-Step Flow */}
      <section id="how-it-works" className="py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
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
            <p className="mt-1 text-xs font-medium text-blue-100 sm:text-sm">
              Mock tests, interactive PYQs, study notes, and instant rank tracking — zero distractions.
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-wrap gap-2.5 sm:w-auto">
            <Link
              to={isAuthenticated && user ? dashboardPath : "/register"}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50 sm:flex-initial"
            >
              {isAuthenticated && user ? "Go to Dashboard" : "Create Free Account"}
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

      {/* RankPe Legal & Quick Links Footer */}
      <RankPeFooter />
    </div>
  );
}

export default LandingPage;
