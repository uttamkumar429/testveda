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
  Headphones,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Timer,
} from "lucide-react";
import BrandLogo from "../components/common/BrandLogo";
import { LEGAL_CONFIG } from "../constants/legalConfig";

const EXAM_TAGS = [
  "Bihar Board 10th & 12th",
  "Bihar Daroga (BPSSC SI)",
  "SSC CGL / CHSL / GD",
  "Railway NTPC & Group D",
  "Banking & Teaching",
];

const PLATFORM_FEATURES = [
  {
    icon: Timer,
    title: "Real CBT Mock Tests",
    description:
      "Timed online tests with Hindi & English switch, question palette, and negative marking just like real exams.",
    tone: "bg-blue-500/15 text-blue-700 border-blue-200",
  },
  {
    icon: FileText,
    title: "PYQs & Study Notes",
    description:
      "Attempt Previous Year Questions as interactive quizzes or read clean PDF papers and chapter notes.",
    tone: "bg-amber-500/15 text-amber-700 border-amber-200",
  },
  {
    icon: BookOpen,
    title: "Exam-Focused Practice",
    description:
      "Select your target exam once — your dashboard shows only relevant tests, daily current affairs, and materials.",
    tone: "bg-emerald-500/15 text-emerald-700 border-emerald-200",
  },
  {
    icon: Award,
    title: "Instant Rank & Solutions",
    description:
      "Get immediate score, accuracy, live leaderboard rank, and clear solutions right after submitting any test.",
    tone: "bg-indigo-500/15 text-indigo-700 border-indigo-200",
  },
];

const POLICY_LINKS = [
  {
    label: "Privacy Policy",
    to: "/privacy-policy",
    desc: "How student data stays safe",
  },
  {
    label: "Terms & Conditions",
    to: "/terms",
    desc: "Platform usage rules",
  },
  {
    label: "Refund Policy",
    to: "/refund-policy",
    desc: "One-time payment & refund rules",
  },
  {
    label: "Contact & Grievance",
    to: "/contact",
    desc: "Reach support quickly",
  },
];

function LandingPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  const dashboardPath =
    user?.role === "admin" || user?.role === "superAdmin"
      ? "/admin/dashboard"
      : "/student/dashboard";

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e9eef6] via-[#f1f5fb] to-[#e7ecf8] text-slate-900">
      {/* Compact Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-300/60 bg-[#0f172a]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center">
            <div className="rounded-xl bg-white/95 px-2.5 py-1 shadow-sm">
              <BrandLogo size="sm" />
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-200 md:flex">
            <a href="#about" className="transition hover:text-white">
              About RankPe
            </a>
            <a href="#support" className="transition hover:text-white">
              Support &amp; Channels
            </a>
            <a href="#policies" className="transition hover:text-white">
              Privacy &amp; Policies
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated && user ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-100">
                <CheckCircle2 size={14} className="text-emerald-400" />
                {user.fullName || user.role || "Signed in"}
              </span>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-white/20 px-3.5 py-1.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-500"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Card — Clear, Simple, Single Primary Action */}
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#0f172a] via-[#13203d] to-[#1e1b4b] p-6 text-white shadow-xl shadow-slate-900/15 sm:p-9 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-200">
                <ShieldCheck size={13} />
                RankPe • Online Exam Practice Platform
              </span>

              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                Simple, Focused Online{" "}
                <span className="bg-gradient-to-r from-blue-300 to-cyan-200 bg-clip-text text-transparent">
                  Mock Tests &amp; PYQs
                </span>
              </h1>

              <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                RankPe is an online practice portal built for Board and
                Competitive exam students. Attempt timed bilingual tests, solve
                Previous Year Questions, read study notes, and track your real
                rank — all in one clean workspace.
              </p>

              {/* Single Primary CTA (Go to Dashboard ONLY here when logged in) */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {isAuthenticated && user ? (
                  <Link
                    to={dashboardPath}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/40 transition hover:bg-blue-500"
                  >
                    Go to Dashboard
                    <ArrowRight size={17} />
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/40 transition hover:bg-blue-500"
                  >
                    Start Practicing Free
                    <ArrowRight size={17} />
                  </Link>
                )}

                <a
                  href="#support"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <Headphones size={16} />
                  Help &amp; Support
                </a>
              </div>

              {/* Supported Exams */}
              <div className="mt-6 flex flex-wrap gap-2">
                {EXAM_TAGS.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-100"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Clean Platform Summary */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-sm">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-blue-200">
                    What RankPe Provides
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                    <Globe size={12} /> Hindi + EN
                  </span>
                </div>

                <ul className="mt-4 space-y-3 text-sm text-slate-100">
                  <li className="flex items-start gap-2.5">
                    <BarChart3 size={17} className="mt-0.5 shrink-0 text-blue-300" />
                    <span>
                      <strong>Timed CBT Tests</strong> with auto-scoring,
                      accuracy, and leaderboard rank.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <FileText size={17} className="mt-0.5 shrink-0 text-amber-300" />
                    <span>
                      <strong>Interactive PYQs &amp; Notes</strong> organized
                      by your selected exam.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-300" />
                    <span>
                      <strong>Clean, Distraction-Free UI</strong> built for
                      focused daily practice.
                    </span>
                  </li>
                </ul>

                {/* Quick Policy Shortcut Inside Hero Card */}
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-3.5 text-xs text-slate-300">
                  <Link to="/privacy-policy" className="underline-offset-2 hover:text-white hover:underline">
                    Privacy Policy
                  </Link>
                  <Link to="/terms" className="underline-offset-2 hover:text-white hover:underline">
                    Terms
                  </Link>
                  <Link to="/refund-policy" className="underline-offset-2 hover:text-white hover:underline">
                    Refund Policy
                  </Link>
                  <Link to="/contact" className="underline-offset-2 hover:text-white hover:underline">
                    Contact
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Support, Official Channels & Policies Hub — Prominent & High Up */}
        <section
          id="support"
          className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12"
        >
          {/* Support & Official Telegram Channels */}
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Headphones size={18} className="text-blue-600" />
                Support &amp; Official Channels
              </h2>
              <Link
                to="/contact"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Open Contact Page →
              </Link>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Facing any issue with login, tests, or payments? Reach out
              directly or join our official Telegram channels.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={`mailto:${LEGAL_CONFIG.supportEmail}`}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50/70"
              >
                <Mail size={15} className="shrink-0 text-blue-600" />
                <span className="truncate">{LEGAL_CONFIG.supportEmail}</span>
              </a>
              <a
                href={`tel:${LEGAL_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50/70"
              >
                <Phone size={15} className="shrink-0 text-emerald-600" />
                <span>{LEGAL_CONFIG.supportPhone}</span>
              </a>
              <a
                href={LEGAL_CONFIG.telegramBoard}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100"
              >
                <span className="flex items-center gap-2">
                  <MessageCircle size={15} className="text-sky-600" />
                  Bihar Board Telegram
                </span>
                <span className="text-[11px] font-bold text-sky-700">@RankPeBoard</span>
              </a>
              <a
                href={LEGAL_CONFIG.telegramGovt}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-900 transition hover:bg-indigo-100"
              >
                <span className="flex items-center gap-2">
                  <MessageCircle size={15} className="text-indigo-600" />
                  Govt Exams Telegram
                </span>
                <span className="text-[11px] font-bold text-indigo-700">@RankPeIn</span>
              </a>
            </div>
          </div>

          {/* Privacy & Platform Policies */}
          <div
            id="policies"
            className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm lg:col-span-6"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ShieldCheck size={18} className="text-emerald-600" />
              Privacy &amp; Platform Policies
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Read how RankPe protects student data, handles support, and
              manages platform policies.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {POLICY_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex flex-col rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 transition hover:border-blue-300 hover:bg-blue-50/70"
                >
                  <span className="flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-blue-700">
                    {item.label}
                    <ArrowRight size={13} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    {item.desc}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Systematic 4-Card Section — What RankPe Does */}
        <section id="about" className="mt-6">
          <div className="rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-sm sm:p-7">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                How RankPe Helps You
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                Built Strictly for Exam Practice — Nothing Extra
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Every section inside RankPe is organized around one goal: help
                students practice consistently and track improvement clearly.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORM_FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-5 transition hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-md"
                  >
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.tone}`}
                    >
                      <Icon size={20} />
                    </div>
                    <h3 className="mt-3.5 text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Consistent Footer */}
      <footer className="mt-4 border-t border-slate-300/70 bg-[#0f172a] py-4 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs sm:flex-row sm:px-6">
          <p className="font-medium text-slate-200">
            © {new Date().getFullYear()} {LEGAL_CONFIG.brandName} • {LEGAL_CONFIG.address}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/privacy-policy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white">
              Terms
            </Link>
            <Link to="/refund-policy" className="hover:text-white">
              Refund Policy
            </Link>
            <Link to="/contact" className="hover:text-white">
              Contact Us
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
