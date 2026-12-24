import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import { LEGAL_CONFIG } from "../../constants/legalConfig";

function RankPeFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Brand */}
          <div className="space-y-3">
            <BrandLogo size="sidebar" subtitle="Exam Prep Platform" />
            <p className="max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Structured online mock tests, exam-oriented test series, PYQs, and
              bilingual practice for Bihar Board (10th/12th) and Government
              Exams.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Official Channels
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  href={LEGAL_CONFIG.telegramBoard}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Bihar Board Telegram (@RankPeBoard)
                </a>
              </li>
              <li>
                <a
                  href={LEGAL_CONFIG.telegramGovt}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Govt Exams Telegram (@RankPeIn)
                </a>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Student Support & Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
              Policies & Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  to="/privacy-policy"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link
                  to="/refund-policy"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Refund & Cancellation Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>
            © {year} {LEGAL_CONFIG.brandName}. All rights reserved.
          </p>
          <p>
            Support:{" "}
            <a
              href={`mailto:${LEGAL_CONFIG.supportEmail}`}
              className="font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300"
            >
              {LEGAL_CONFIG.supportEmail}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default RankPeFooter;
