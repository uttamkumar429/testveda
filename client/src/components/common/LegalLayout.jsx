import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "./BrandLogo";
import RankPeFooter from "./RankPeFooter";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function LegalLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-200">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" aria-label="RankPe Home">
            <BrandLogo size="sidebar" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
                {subtitle}
              </p>
            )}
            <p className="mt-3 text-xs font-medium text-slate-400">
              Last Updated: {LEGAL_CONFIG.effectiveDate}
            </p>
          </div>

          <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700 sm:text-[15px] dark:text-slate-300">
            {children}
          </div>
        </div>
      </main>

      <RankPeFooter />
    </div>
  );
}

export default LegalLayout;
