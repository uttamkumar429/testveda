import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import { toastService } from "../../lib/toast";
import {
  downloadExamCSV,
  downloadExamExcel,
  downloadStudentReportPDF,
  getExamAttempts,
  getExamStatistics,
  getPublishedExams,
  getStudentReport,
} from "../../services/adminReportService";

const PASS_PERCENTAGE = 33;

const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const getFilenameFromResponse = (response, fallback) => {
  const disposition = response.headers?.["content-disposition"] || "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?([^;]+)/i);
  if (!match?.[1]) return fallback;
  return match[1].trim().replace(/^['"]|['"]$/g, "") || fallback;
};

const downloadResponse = (response, fallbackFilename) => {
  const blob = response.data;
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = getFilenameFromResponse(response, fallbackFilename);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
};

const isSubmitted = (status) =>
  String(status || "").toUpperCase() === "SUBMITTED";

function Reports() {
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [statistics, setStatistics] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loadingExams, setLoadingExams] = useState(true);
  const [loadingReport, setLoadingReport] = useState(false);
  const [downloadType, setDownloadType] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | PASS | FAIL | IN_PROGRESS

  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [studentReport, setStudentReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  const loadPublished = async () => {
    try {
      setLoadingExams(true);
      const data = await getPublishedExams();
      const list = Array.isArray(data) ? data : [];
      setExams(list);
      setSelectedExamId((current) => {
        if (current && list.some((e) => e._id === current)) return current;
        return list[0]?._id || "";
      });
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Failed to load published exams."
      );
    } finally {
      setLoadingExams(false);
    }
  };

  useEffect(() => {
    loadPublished();
  }, []);

  const loadReportData = async (snapshotId = selectedExamId) => {
    if (!snapshotId) return;
    try {
      setLoadingReport(true);
      const [statsData, attemptsData] = await Promise.all([
        getExamStatistics(snapshotId),
        getExamAttempts(snapshotId),
      ]);
      setStatistics(statsData);
      setAttempts(Array.isArray(attemptsData) ? attemptsData : []);
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Failed to load exam report."
      );
      setStatistics(null);
      setAttempts([]);
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    if (selectedExamId) {
      loadReportData(selectedExamId);
    }
  }, [selectedExamId]);

  const selectedExam = useMemo(
    () => exams.find((e) => e._id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  // Rank submitted attempts by marks desc, then timeTaken asc
  const rankedAttempts = useMemo(() => {
    const submittedList = attempts
      .filter((a) => isSubmitted(a.status))
      .sort((a, b) => {
        const diff = Number(b.obtainedMarks ?? 0) - Number(a.obtainedMarks ?? 0);
        if (diff !== 0) return diff;
        return Number(a.timeTaken ?? 9999) - Number(b.timeTaken ?? 9999);
      });

    const rankMap = new Map();
    submittedList.forEach((a, idx) => {
      rankMap.set(String(a.attemptId), idx + 1);
    });

    return attempts
      .map((a) => ({
        ...a,
        rank: rankMap.get(String(a.attemptId)) || null,
        passed:
          isSubmitted(a.status) && Number(a.percentage ?? 0) >= PASS_PERCENTAGE,
      }))
      .sort((a, b) => {
        if (a.rank && b.rank) return a.rank - b.rank;
        if (a.rank) return -1;
        if (b.rank) return 1;
        return new Date(b.startedAt || 0) - new Date(a.startedAt || 0);
      });
  }, [attempts]);

  const filteredAttempts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rankedAttempts.filter((a) => {
      if (statusFilter === "PASS" && !(isSubmitted(a.status) && a.passed)) {
        return false;
      }
      if (statusFilter === "FAIL" && !(isSubmitted(a.status) && !a.passed)) {
        return false;
      }
      if (statusFilter === "IN_PROGRESS" && isSubmitted(a.status)) {
        return false;
      }
      if (q) {
        const hay = `${a.fullName || ""} ${a.email || ""} ${a.userId || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rankedAttempts, statusFilter, searchTerm]);

  const handleExport = async (type) => {
    if (!selectedExamId || downloadType) return;
    try {
      setDownloadType(type);
      const res =
        type === "csv"
          ? await downloadExamCSV(selectedExamId)
          : await downloadExamExcel(selectedExamId);
      const ext = type === "csv" ? "csv" : "xlsx";
      downloadResponse(res, `exam-report-${selectedExamId}.${ext}`);
      toastService.success(
        `Exam report exported as ${ext.toUpperCase()} successfully.`
      );
    } catch (error) {
      toastService.error(
        error.response?.data?.message || `Failed to export ${type.toUpperCase()}.`
      );
    } finally {
      setDownloadType("");
    }
  };

  const handleDownloadStudentPdf = async (attemptId) => {
    if (!attemptId || downloadType) return;
    try {
      setDownloadType(`pdf-${attemptId}`);
      const res = await downloadStudentReportPDF(attemptId);
      downloadResponse(res, `student-report-${attemptId}.pdf`);
      toastService.success("Student PDF report downloaded.");
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Failed to download PDF report."
      );
    } finally {
      setDownloadType("");
    }
  };

  const handleOpenStudentReport = async (attempt) => {
    setSelectedAttempt(attempt);
    setStudentReport(null);
    setReportLoading(true);
    try {
      const res = await getStudentReport(attempt.attemptId);
      setStudentReport(res?.data || res);
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Failed to load student report details."
      );
    } finally {
      setReportLoading(false);
    }
  };

  const dist = statistics?.scoreDistribution || {
    excellent: 0,
    good: 0,
    average: 0,
    belowPass: 0,
  };
  const submittedTotal = statistics?.submitted || 0;

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        {/* Header + Export Actions */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <BarChart3 size={14} />
              <span>Examination Analytics &amp; Exports</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Exam Reports
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review student rankings, pass rates, question-level breakdowns, and export official CSV, Excel, or PDF reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => loadReportData(selectedExamId)}
              disabled={!selectedExamId || loadingReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loadingReport ? "animate-spin" : ""}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport("csv")}
              disabled={!selectedExamId || Boolean(downloadType)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              <FileText size={16} />
              <span>{downloadType === "csv" ? "Exporting..." : "Export CSV"}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport("excel")}
              disabled={!selectedExamId || Boolean(downloadType)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
            >
              <FileSpreadsheet size={16} />
              <span>
                {downloadType === "excel" ? "Exporting..." : "Export Excel"}
              </span>
            </button>
          </div>
        </div>

        {/* Exam Selector */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Select Published Exam ({exams.length} available)
              </label>
              {loadingExams ? (
                <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
              ) : exams.length === 0 ? (
                <p className="text-sm text-amber-700">
                  No published exams found yet. Publish a test first from Admin &rarr; Tests.
                </p>
              ) : (
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  {exams.map((exam) => (
                    <option key={exam._id} value={exam._id}>
                      {exam.title}
                      {exam.targetExam ? ` • [${exam.targetExam}]` : ""}
                      {exam.subject ? ` — ${exam.subject}` : ""} (
                      {exam.totalQuestions || 0} Qs / {exam.totalMarks || 0} Marks)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {selectedExam && (
              <div className="flex flex-wrap gap-2 text-xs">
                {selectedExam.targetExam && (
                  <span className="rounded-lg bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-700">
                    {selectedExam.targetExam}
                  </span>
                )}
                <span className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700">
                  {selectedExam.duration || 0} mins &bull;{" "}
                  {selectedExam.totalMarks || 0} marks
                </span>
              </div>
            )}
          </div>
        </div>

        {/* KPI Stat Cards */}
        {loadingReport ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : statistics ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Total Attempts
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {statistics.totalStudents || 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {statistics.submitted || 0} submitted &bull;{" "}
                      {statistics.running || 0} in progress
                    </p>
                  </div>
                  <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                    <Users size={20} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Average Score
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {statistics.averageMarks ?? 0}
                      <span className="text-base font-medium text-slate-400">
                        /{statistics.totalMarks || selectedExam?.totalMarks || 0}
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-medium text-indigo-600">
                      {statistics.averagePercentage ?? 0}% average accuracy
                    </p>
                  </div>
                  <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                    <TrendingUp size={20} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Highest / Lowest
                    </p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {statistics.highestMarks ?? 0}
                      <span className="mx-1.5 text-lg font-normal text-slate-300">
                        /
                      </span>
                      <span className="text-xl text-slate-500">
                        {statistics.lowestMarks ?? 0}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Top vs lowest submitted score
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                    <Award size={20} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Pass Rate (&ge;{PASS_PERCENTAGE}%)
                    </p>
                    <p className="mt-2 text-3xl font-bold text-emerald-600">
                      {statistics.passPercentage ?? 0}%
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {statistics.passedCount ?? 0} passed &bull;{" "}
                      {statistics.failedCount ?? 0} failed
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                    <CheckCircle2 size={20} />
                  </div>
                </div>
              </div>
            </div>

            {/* Score Distribution Bar */}
            {submittedTotal > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-800">
                    Score Distribution ({submittedTotal} Submitted)
                  </h2>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      85%+ ({dist.excellent})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                      60–84% ({dist.good})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      33–59% ({dist.average})
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      &lt;33% ({dist.belowPass})
                    </span>
                  </div>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  {dist.excellent > 0 && (
                    <div
                      className="bg-emerald-500 transition-all"
                      style={{ width: `${(dist.excellent / submittedTotal) * 100}%` }}
                    />
                  )}
                  {dist.good > 0 && (
                    <div
                      className="bg-blue-500 transition-all"
                      style={{ width: `${(dist.good / submittedTotal) * 100}%` }}
                    />
                  )}
                  {dist.average > 0 && (
                    <div
                      className="bg-amber-400 transition-all"
                      style={{ width: `${(dist.average / submittedTotal) * 100}%` }}
                    />
                  )}
                  {dist.belowPass > 0 && (
                    <div
                      className="bg-rose-500 transition-all"
                      style={{ width: `${(dist.belowPass / submittedTotal) * 100}%` }}
                    />
                  )}
                </div>
              </div>
            )}
          </>
        ) : null}

        {/* Student Attempts Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "ALL", label: `All (${rankedAttempts.length})` },
                {
                  id: "PASS",
                  label: `Passed (${
                    rankedAttempts.filter((a) => isSubmitted(a.status) && a.passed)
                      .length
                  })`,
                },
                {
                  id: "FAIL",
                  label: `Failed (${
                    rankedAttempts.filter((a) => isSubmitted(a.status) && !a.passed)
                      .length
                  })`,
                },
                {
                  id: "IN_PROGRESS",
                  label: `In Progress (${
                    rankedAttempts.filter((a) => !isSubmitted(a.status)).length
                  })`,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    statusFilter === tab.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student name, email, ID..."
                className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {loadingReport ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Loading student attempts...
            </div>
          ) : filteredAttempts.length === 0 ? (
            <div className="p-12 text-center">
              <Users size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                No student attempts found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {attempts.length === 0
                  ? "No student has attempted this published exam yet."
                  : "Try clearing the search or status filter."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Rank</th>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Score</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Time</th>
                    <th className="px-5 py-3.5">Submitted</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttempts.map((attempt) => {
                    const submittedFlag = isSubmitted(attempt.status);
                    return (
                      <tr
                        key={attempt.attemptId}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5 font-bold">
                          {attempt.rank ? (
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                                attempt.rank === 1
                                  ? "bg-amber-100 text-amber-800"
                                  : attempt.rank === 2
                                    ? "bg-slate-200 text-slate-700"
                                    : attempt.rank === 3
                                      ? "bg-orange-100 text-orange-800"
                                      : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              #{attempt.rank}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {attempt.fullName || "Unknown Student"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {attempt.email || attempt.userId || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-slate-900">
                            {attempt.obtainedMarks ?? 0} / {attempt.totalMarks ?? 0}
                          </p>
                          <p className="text-xs text-slate-500">
                            {Number(attempt.percentage ?? 0).toFixed(1)}%
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          {!submittedFlag ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                              <Clock size={12} /> In Progress
                            </span>
                          ) : attempt.passed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 size={12} /> Pass
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              <XCircle size={12} /> Fail
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {attempt.timeTaken ?? 0} min
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatDateTime(attempt.submittedAt || attempt.startedAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentReport(attempt)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              <Eye size={13} /> View
                            </button>
                            <button
                              type="button"
                              disabled={
                                downloadType === `pdf-${attempt.attemptId}`
                              }
                              onClick={() =>
                                handleDownloadStudentPdf(attempt.attemptId)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              <Download size={13} /> PDF
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Student Attempt Modal */}
      {selectedAttempt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Student Performance Report
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedAttempt.fullName} ({selectedAttempt.email})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleDownloadStudentPdf(selectedAttempt.attemptId)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download size={13} /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAttempt(null);
                    setStudentReport(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {reportLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading question-by-question report...
                </div>
              ) : !studentReport ? (
                <div className="py-12 text-center text-sm text-rose-600">
                  Unable to load detailed report.
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Marks
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-slate-900">
                        {studentReport.summary?.obtainedMarks ?? 0}/
                        {studentReport.summary?.totalMarks ?? 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Percentage
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-blue-700">
                        {Number(studentReport.summary?.percentage ?? 0).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Time Taken
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-slate-900">
                        {studentReport.summary?.timeTaken ?? 0} min
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Status
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-emerald-700">
                        {studentReport.summary?.status || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-800">
                      Question-by-Question Breakdown (
                      {studentReport.questions?.length || 0})
                    </h4>
                    {(studentReport.questions || []).map((q, idx) => {
                      const skipped = !q.selectedAnswer;
                      return (
                        <div
                          key={q.questionId || idx}
                          className={`rounded-xl border p-4 text-xs ${
                            skipped
                              ? "border-slate-200 bg-slate-50/50"
                              : q.isCorrect
                                ? "border-emerald-200 bg-emerald-50/40"
                                : "border-rose-200 bg-rose-50/40"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold text-slate-900">
                              Q{idx + 1}. {q.question}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                skipped
                                  ? "bg-slate-200 text-slate-600"
                                  : q.isCorrect
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {skipped
                                ? "Skipped (0)"
                                : q.isCorrect
                                  ? `Correct (+${q.marksAwarded ?? 0})`
                                  : `Wrong (${q.marksAwarded ?? 0})`}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-4 text-slate-600">
                            <span>
                              Student Answer:{" "}
                              <strong className="text-slate-900">
                                {q.selectedAnswer || "Not Answered"}
                              </strong>
                            </span>
                            <span>
                              Correct Answer:{" "}
                              <strong className="text-emerald-700">
                                {q.correctAnswer}
                              </strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Reports;
