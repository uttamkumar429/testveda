import { ExternalLink } from "lucide-react";

const BOARD_CHANNEL = {
  handle: "@RankPeBoard",
  url: "https://t.me/RankPeBoard",
  label: "Bihar Board 10th & 12th",
  shortLabel: "Join @RankPeBoard",
};

const GOVT_CHANNEL = {
  handle: "@RankPeIn",
  url: "https://t.me/RankPeIn",
  label: "SSC, Railway & Bihar Govt Exams",
  shortLabel: "Join @RankPeIn",
};

const isBoardTarget = (examName = "") => {
  const lower = String(examName || "").toLowerCase();
  return (
    lower.includes("board") ||
    lower.includes("class 10") ||
    lower.includes("class 12") ||
    lower.includes("class 9") ||
    lower.includes("class 11") ||
    lower.includes("matric") ||
    lower.includes("bseb") ||
    lower.includes("cbse") ||
    lower.includes("icse")
  );
};

function TelegramIcon({ className = "h-5 w-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M21.944 4.186a1.5 1.5 0 0 0-1.6-.225L2.93 11.15a1.45 1.45 0 0 0 .095 2.71l4.17 1.37 1.62 5.05a1.2 1.2 0 0 0 2.01.47l2.33-2.36 4.24 3.12a1.5 1.5 0 0 0 2.36-.91l2.63-14.95a1.5 1.5 0 0 0-.441-1.464ZM9.74 14.37l-.72 3.1-.95-2.97 9.6-6.25-7.93 6.12Z" />
    </svg>
  );
}

function TelegramJoinBanner({ targetExam = "", variant = "dashboard", onLinkClick }) {
  const boardFirst = isBoardTarget(targetExam);
  const primary = boardFirst ? BOARD_CHANNEL : GOVT_CHANNEL;
  const secondary = boardFirst ? GOVT_CHANNEL : BOARD_CHANNEL;

  if (variant === "sidebar") {
    return (
      <a
        href={primary.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onLinkClick?.()}
        className="mb-2 flex w-full items-center justify-between gap-2 rounded-xl bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-800/60 dark:hover:bg-sky-900/50"
      >
        <span className="flex items-center gap-2.5 truncate">
          <TelegramIcon className="h-5 w-5 shrink-0 text-sky-500" />
          <span className="truncate">Join Telegram</span>
        </span>
        <ExternalLink size={15} className="shrink-0 opacity-75" />
      </a>
    );
  }

  const isResult = variant === "result";
  const heading = isResult
    ? "Topper List, VVI Notes & Next Free Live Test"
    : "Join RankPe Official Telegram Channels";
  const desc = isResult
    ? `Join ${primary.handle} (${primary.label}) for daily VVI quizzes, PDF notes and Sunday Mega Live Test ranks.`
    : "Get daily free mock test alerts, 6:30 AM Current Affairs, VVI PDFs & Sunday Topper Lists directly on Telegram.";

  return (
    <section className="rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-50 via-blue-50 to-indigo-50 p-5 shadow-xs dark:border-sky-800/50 dark:from-slate-900 dark:via-slate-900 dark:to-sky-950/40">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-md shadow-sky-500/25">
            <TelegramIcon className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {heading}
            </h3>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              {desc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={primary.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            <TelegramIcon className="h-4 w-4" />
            <span>{primary.shortLabel}</span>
            <ExternalLink size={14} />
          </a>

          <a
            href={secondary.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-600"
          >
            <span>{secondary.shortLabel}</span>
            <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </section>
  );
}

export default TelegramJoinBanner;
