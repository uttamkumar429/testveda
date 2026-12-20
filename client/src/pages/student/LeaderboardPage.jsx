import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Award, Clock, Crown, Medal, Trophy, Users } from "lucide-react";
import studentHubService from "../../services/studentHubService";

const formatTime = (sec = 0) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
};

function LeaderboardPage() {
  const [data, setData] = useState({
    mode: "overall",
    totalParticipants: 0,
    leaderboard: [],
    currentUserEntry: null,
    availableTests: [],
  });
  const [selectedTest, setSelectedTest] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await studentHubService.getLeaderboard(selectedTest);
        if (active) setData(res);
      } catch {
        toast.error("Failed to load leaderboard.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedTest]);

  const topThree = data.leaderboard.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              <Crown size={14} />
              Live Challenge Rankings
            </span>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Student Leaderboard
            </h1>
            <p className="mt-1 text-sm text-amber-50">
              Compare your score and speed against top performers across mock
              tests.
            </p>
          </div>

          <select
            value={selectedTest}
            onChange={(e) => setSelectedTest(e.target.value)}
            className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs focus:outline-none"
          >
            <option value="">Overall Champions (All Tests)</option>
            {data.availableTests.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title} ({t.subject})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Current User Highlight */}
      {data.currentUserEntry && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              #{data.currentUserEntry.rank}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                Your Current Standing
              </p>
              <p className="text-base font-bold text-slate-900">
                {data.currentUserEntry.fullName} —{" "}
                {data.currentUserEntry.percentage}%
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 sm:text-sm">
            <span>
              Marks: {data.currentUserEntry.obtainedMarks}/
              {data.currentUserEntry.totalMarks}
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Users size={15} /> {data.totalParticipants} Students
            </span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-60 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        </div>
      ) : data.leaderboard.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Trophy size={36} className="mx-auto text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-700">
            No Submissions Yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Attempt a mock test to claim the #1 spot on the leaderboard!
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {topThree.map((entry, idx) => {
              const badgeStyles = [
                "border-amber-300 bg-amber-50/70 text-amber-800",
                "border-slate-300 bg-slate-50 text-slate-800",
                "border-orange-300 bg-orange-50/70 text-orange-800",
              ][idx];

              const rankLabel = ["1st Place", "2nd Place", "3rd Place"][idx];

              return (
                <div
                  key={entry.studentId}
                  className={`rounded-2xl border-2 p-5 shadow-xs ${badgeStyles} ${
                    entry.isCurrentUser ? "ring-2 ring-blue-500" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase">
                      {idx === 0 ? (
                        <Crown size={16} className="text-amber-500" />
                      ) : (
                        <Medal size={16} />
                      )}
                      {rankLabel}
                    </span>
                    <span className="text-lg font-extrabold">
                      {entry.percentage}%
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    {entry.profilePhoto ? (
                      <img
                        src={entry.profilePhoto}
                        alt={entry.fullName}
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-white"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-base font-bold text-slate-700 shadow-xs">
                        {entry.fullName?.charAt(0)?.toUpperCase() || "S"}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">
                        {entry.fullName} {entry.isCurrentUser && "(You)"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {entry.preferredExam || `${entry.testsTaken} Test(s)`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-xs font-medium">
                    <span>
                      Marks: {entry.obtainedMarks}/{entry.totalMarks}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} /> {formatTime(entry.timeTaken)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full Rankings Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Rank</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Tests</th>
                    <th className="px-5 py-3.5">Marks</th>
                    <th className="px-5 py-3.5">Score %</th>
                    <th className="px-5 py-3.5">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.leaderboard.map((row) => (
                    <tr
                      key={row.studentId}
                      className={
                        row.isCurrentUser
                          ? "bg-blue-50/70 font-semibold"
                          : "hover:bg-slate-50"
                      }
                    >
                      <td className="px-5 py-3.5 font-bold text-slate-800">
                        #{row.rank}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-medium text-slate-900">
                            {row.fullName}
                          </span>
                          {row.isCurrentUser && (
                            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              YOU
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {row.testsTaken}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {row.obtainedMarks}/{row.totalMarks}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          <Award size={12} />
                          {row.percentage}%
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {formatTime(row.timeTaken)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default LeaderboardPage;
