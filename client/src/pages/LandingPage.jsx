import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Award,
  BarChart3,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  FileText,
  Globe,
  MessageCircle,
  Newspaper,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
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

const SPECIAL_FEATURES = [
  {
    icon: NotebookPen,
    title: "Mistake Notebook",
    description:
      "Every wrong answer is saved automatically so you can revise weak questions directly before exam day.",
    tone: "bg-rose-500/10 text-rose-700 border-rose-200",
  },
  {
    icon: BookmarkCheck,
    title: "Saved Questions",
    description:
      "Bookmark tricky or important questions during practice and review them anytime in one place.",
    tone: "bg-amber-500/10 text-amber-700 border-amber-200",
  },
  {
    icon: Newspaper,
    title: "Daily Current Affairs",
    description:
      "Stay updated with concise, exam-focused daily current affairs right inside your student portal.",
    tone: "bg-sky-500/10 text-sky-700 border-sky-200",
  },
  {
    icon: Trophy,
    title: "Live Leaderboard",
    description:
      "Compare your score, accuracy, and speed with other serious students after every test attempt.",
    tone: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  },
];

const PLATFORM_FEATURES = [
  {
    icon: Timer,
    title: "Real CBT Mock Tests",
    description:
      "Timed online tests with Hindi & English switch, question palette, and negative marking just like real exams.",
    tone: "bg-blue-500/10 text-blue-700 border-blue-200",
  },
  {
    icon: FileText,
    title: "PYQs & Study Notes",
    description:
      "Attempt Previous Year Questions as interactive quizzes or read clean PDF papers and chapter notes.",
    tone: "bg-indigo-500/10 text-indigo-700 border-indigo-200",
  },
  {
    icon: BookOpen,
    title: "Chapter-Wise Tests",
    description:
      "Build concepts topic-by-topic with chapter tests and structured Test Series tailored to your exam.",
    tone: "bg-violet-500/10 text-violet-700 border-violet-200",
  },
  {
    icon: Award,
    title: "Anti-Cheat Exam Mode",
    description:
      "Fullscreen lock, tab-switch alerts, and instant automated evaluation built for fair serious practice.",
    tone: "bg-teal-500/10 text-teal-700 border-teal-200",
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
            <a href="#special" className="transition hover:text-white">
              What&apos;s Special
            </a>
            <a href="#about" className="transition hover:text-white">
              Features
            </a>
            <a href="#telegram" className="transition hover:text-white">
              Telegram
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
                  href="#special"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <Sparkles size={16} />
                  What&apos;s Special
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
                    <NotebookPen size={17} className="mt-0.5 shrink-0 text-rose-300" />
                    <span>
                      <strong>Mistake Notebook &amp; Bookmarks</strong> for
                      smart last-minute revision.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* What Makes RankPe Special + Official Telegram Channels */}
        <section id="special" className="mt-6">
          <div className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm sm:p-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
                  <Sparkles size={13} />
                  Extra Inside RankPe
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  What Makes RankPe Special for Students
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Beyond regular mock tests, built-in tools help you fix weak
                  topics and stay exam-ready every day.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SPECIAL_FEATURES.map((item) => {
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

            {/* Clean Official Telegram Channels Strip */}
            <div
              id="telegram"
              className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-5 sm:grid-cols-2"
            >
              <a
                href={LEGAL_CONFIG.telegramBoard}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-sm font-semibold text-sky-900 transition hover:bg-sky-100"
              >
                <span className="flex items-center gap-2.5">
                  <MessageCircle size={18} className="text-sky-600" />
                  <span>
                    <span className="block font-bold">Bihar Board Telegram</span>
                    <span className="block text-xs font-normal text-sky-700">
                      Daily Class 10th &amp; 12th tests &amp; updates
                    </span>
                  </span>
                </span>
                <span className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-sky-700">
                  @RankPeBoard
                </span>
              </a>

              <a
                href={LEGAL_CONFIG.telegramGovt}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3.5 text-sm font-semibold text-indigo-900 transition hover:bg-indigo-100"
              >
                <span className="flex items-center gap-2.5">
                  <MessageCircle size={18} className="text-indigo-600" />
                  <span>
                    <span className="block font-bold">Govt Exams Telegram</span>
                    <span className="block text-xs font-normal text-indigo-700">
                      Daily SSC, Railway &amp; Bihar Daroga practice
                    </span>
                  </span>
                </span>
                <span className="rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-indigo-700">
                  @RankPeIn
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* Systematic 4-Card Section — Core Exam Features */}
        <section id="about" className="mt-6">
          <div className="rounded-3xl border border-slate-200 bg-white/85 p-6 shadow-sm sm:p-7">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Core Platform Features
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

      {/* Minimal Consistent Footer with Legal & Support Links */}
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
