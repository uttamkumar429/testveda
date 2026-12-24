function StatisticsCards({
  correctAnswers = 0,
  wrongAnswers = 0,
  skippedAnswers = 0,
  timeTaken = 0,
  submittedAt,
}) {
  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const min = Math.floor(safeSeconds / 60);
    const sec = safeSeconds % 60;
    return `${min}m ${sec}s`;
  };

  const formattedDate = submittedAt
    ? new Date(submittedAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

  const cards = [
    {
      title: "Correct",
      value: Number(correctAnswers) || 0,
      accent: "text-emerald-700 dark:text-emerald-300",
    },
    {
      title: "Wrong",
      value: Number(wrongAnswers) || 0,
      accent: "text-red-600 dark:text-red-300",
    },
    {
      title: "Skipped",
      value: Number(skippedAnswers) || 0,
      accent: "text-slate-700 dark:text-slate-200",
    },
    {
      title: "Time Taken",
      value: formatTime(timeTaken),
      accent: "text-blue-700 dark:text-blue-300",
    },
    {
      title: "Submitted At",
      value: formattedDate,
      accent: "text-slate-900 dark:text-slate-100",
      spanFullMobile: true,
    },
  ];

  return (
    <section>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.title}
            className={`rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900 ${
              card.spanFullMobile ? "col-span-2 lg:col-span-1" : ""
            }`}
          >
            <p className="text-xs font-medium text-slate-500 sm:text-sm dark:text-slate-400">
              {card.title}
            </p>
            <h3
              className={`mt-1.5 break-words text-lg font-bold sm:mt-2 sm:text-2xl ${card.accent}`}
            >
              {card.value}
            </h3>
          </div>
        ))}
      </div>
    </section>
  );
}

export default StatisticsCards;
