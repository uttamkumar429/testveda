import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Medal,
  RefreshCw,
  Search,
  TrendingUp,
  Trophy,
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
  getAllAdminResults,
  getPublishedExams,
  getStudentReport,
} from "../../services/adminReportService";

const formatDateTime = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-IN", {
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
  const a = document.createElement("a");
  a.href = url;
  a.download = getFilenameFromResponse(response, fallbackFilename);
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
};

function Results() {
  const [exams, setExams] = useState([]);
  const [snapshotId, setSnapshotId] = useState("");
  const [targetExam, setTargetExam] = useState("");
  const [resultStatus, setResultStatus] = useState("ALL"); // ALL | PASS | FAIL
  const [sort, setSort] = useState("latest"); // latest | highest | lowest
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadType, setDownloadType] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // all | weak

  // Student scorecard modal
  const [selectedRow, setSelectedRow] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [loadingCard, setLoadingCard] = useState(false);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  // Load published exams for filter dropdown
  useEffect(() => {
    let active = true;
    getPublishedExams()
      .then((list) => {
        if (active && Array.isArray(list)) setExams(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadResults = async () => {
    try {
      setLoading(true);
      const res = await getAllAdminResults({
        snapshotId,
        targetExam,
        resultStatus,
        search: debouncedSearch,
        sort,
        page,
        limit: 15,
      });
      setData(res);
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Failed to load student results."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, [snapshotId, targetExam, resultStatus, debouncedSearch, sort, page]);

  const handleOpenScorecard = async (row) => {
    setSelectedRow(row);
    setScorecard(null);
    setLoadingCard(true);
    try {
      const res = await getStudentReport(row.attemptId);
      setScorecard(res?.data || res);
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Unable to load scorecard."
      );
    } finally {
      setLoadingCard(false);
    }
  };

  const handleDownloadPdf = async (attemptId) => {
    if (!attemptId || downloadType) return;
    try {
      setDownloadType(`pdf-${attemptId}`);
      const res = await downloadStudentReportPDF(attemptId);
      downloadResponse(res, `student-result-${attemptId}.pdf`);
      toastService.success("Student result PDF downloaded.");
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Failed to download PDF."
      );
    } finally {
      setDownloadType("");
    }
  };

  const handleExamExport = async (type) => {
    if (!snapshotId || downloadType) return;
    try {
      setDownloadType(type);
      const res =
        type === "csv"
          ? await downloadExamCSV(snapshotId)
          : await downloadExamExcel(snapshotId);
      const ext = type === "csv" ? "csv" : "xlsx";
      downloadResponse(res, `exam-results-${snapshotId}.${ext}`);
      toastService.success(`Exported ${ext.toUpperCase()} successfully.`);
    } catch (error) {
      toastService.error(
        error.response?.data?.message || `Failed to export ${type.toUpperCase()}.`
      );
    } finally {
      setDownloadType("");
    }
  };

  const summary = data?.summary || {
    totalResults: 0,
    uniqueStudents: 0,
    passedCount: 0,
    failedCount: 0,
    averagePercentage: 0,
    passRate: 0,
    highestPercentage: 0,
  };
  const topPerformers = data?.topPerformers || [];
  const weakStudents = data?.weakStudents || [];
  const targetExams = data?.targetExams || [];
  const results = data?.results || [];
  const pagination = data?.pagination || {
    page: 1,
    totalPages: 1,
    total: 0,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        {/* Header */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Trophy size={14} />
              <span>Student Results &amp; Merit Leaderboard</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Results Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track all submitted student results across exams, identify top rankers and weak performers, and download official PDF scorecards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadResults}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              <span>Refresh</span>
            </button>

            {snapshotId && (
              <>
                <button
                  type="button"
                  onClick={() => handleExamExport("csv")}
                  disabled={Boolean(downloadType)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <FileText size={15} />
                  <span>{downloadType === "csv" ? "..." : "CSV"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExamExport("excel")}
                  disabled={Boolean(downloadType)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <FileSpreadsheet size={15} />
                  <span>{downloadType === "excel" ? "..." : "Excel"}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Total Results
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">
                  {summary.totalResults}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {summary.uniqueStudents} unique students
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
                <p className="mt-2 text-3xl font-bold text-indigo-700">
                  {summary.averagePercentage}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Across matching submissions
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
                  Pass Rate
                </p>
                <p className="mt-2 text-3xl font-bold text-emerald-600">
                  {summary.passRate}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {summary.passedCount} passed &bull; {summary.failedCount} failed
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                <CheckCircle2 size={20} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Highest Score
                </p>
                <p className="mt-2 text-3xl font-bold text-amber-600">
                  {summary.highestPercentage}%
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Top performer percentage
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                <Award size={20} />
              </div>
            </div>
          </div>
        </div>

        {/* Top 3 Performers Podium */}
        {topPerformers.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Medal size={18} className="text-amber-400" />
                <h2 className="text-base font-bold">
                  Top Performers {snapshotId ? "(Selected Exam)" : "(Overall)"}
                </h2>
              </div>
              <span className="text-xs text-indigo-200">
                Ranked by Percentage &amp; Completion Speed
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {topPerformers.map((top) => (
                <div
                  key={top.attemptId}
                  onClick={() => handleOpenScorecard(top)}
                  className={`cursor-pointer rounded-xl border p-4 transition hover:-translate-y-0.5 ${
                    top.rank === 1
                      ? "border-amber-400/50 bg-amber-400/10"
                      : top.rank === 2
                        ? "border-slate-300/30 bg-white/10"
                        : "border-orange-400/30 bg-orange-400/10"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        top.rank === 1
                          ? "bg-amber-400 text-slate-900"
                          : top.rank === 2
                            ? "bg-slate-200 text-slate-900"
                            : "bg-orange-400 text-slate-900"
                      }`}
                    >
                      #{top.rank} Rank
                    </span>
                    <span className="text-lg font-extrabold text-white">
                      {top.percentage}%
                    </span>
                  </div>
                  <p className="mt-2.5 truncate text-sm font-bold text-white">
                    {top.fullName}
                  </p>
                  <p className="truncate text-xs text-indigo-200">
                    {top.examTitle}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-indigo-100/80">
                    <span>
                      Marks: {top.obtainedMarks}/{top.totalMarks}
                    </span>
                    <span>{top.timeTaken} min</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name, email, ID, or exam..."
                className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={snapshotId}
              onChange={(e) => {
                setSnapshotId(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">All Published Exams</option>
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.title}
                </option>
              ))}
            </select>

            <select
              value={targetExam}
              onChange={(e) => {
                setTargetExam(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">All Target Exams</option>
              {targetExams.map((te) => (
                <option key={te} value={te}>
                  {te}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="latest">Sort: Latest First</option>
              <option value="highest">Sort: Highest % First</option>
              <option value="lowest">Sort: Lowest % First</option>
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "ALL", label: "All Results" },
                { id: "PASS", label: "Passed Only" },
                { id: "FAIL", label: "Failed Only" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setResultStatus(st.id);
                    setActiveTab("all");
                    setPage(1);
                  }}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    activeTab === "all" && resultStatus === st.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {st.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setActiveTab("weak")}
                className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  activeTab === "weak"
                    ? "bg-rose-600 text-white"
                    : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                <AlertTriangle size={12} /> Needs Attention ({weakStudents.length})
              </button>
            </div>

            {(snapshotId || targetExam || search || resultStatus !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSnapshotId("");
                  setTargetExam("");
                  setSearch("");
                  setResultStatus("ALL");
                  setActiveTab("all");
                  setPage(1);
                }}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Results Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading student results...
            </div>
          ) : (activeTab === "weak" ? weakStudents : results).length === 0 ? (
            <div className="p-12 text-center">
              <Trophy size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {activeTab === "weak"
                  ? "No weak students (<33%) found"
                  : "No submitted results found"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try adjusting your exam or search filters.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">Exam</th>
                      <th className="px-5 py-3.5">Score</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Time</th>
                      <th className="px-5 py-3.5">Submitted</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(activeTab === "weak" ? weakStudents : results).map((row) => (
                      <tr
                        key={row.attemptId}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {row.fullName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {row.email || row.userId || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-800 line-clamp-1">
                            {row.examTitle}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {row.targetExam && (
                              <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                {row.targetExam}
                              </span>
                            )}
                            {row.subject && (
                              <span className="text-[11px] text-slate-400">
                                {row.subject}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">
                              {row.obtainedMarks}/{row.totalMarks}
                            </span>
                            <span className="text-xs font-semibold text-indigo-600">
                              ({row.percentage}%)
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                row.percentage >= 75
                                  ? "bg-emerald-500"
                                  : row.percentage >= 33
                                    ? "bg-blue-500"
                                    : "bg-rose-500"
                              }`}
                              style={{
                                width: `${Math.min(100, Math.max(0, row.percentage))}%`,
                              }}
                            />
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          {row.passed ? (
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
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} className="text-slate-400" />
                            {row.timeTaken}m
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {formatDateTime(row.submittedAt)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenScorecard(row)}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                            >
                              <Eye size={13} /> Scorecard
                            </button>
                            <button
                              type="button"
                              disabled={downloadType === `pdf-${row.attemptId}`}
                              onClick={() => handleDownloadPdf(row.attemptId)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              <Download size={13} /> PDF
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {activeTab === "all" && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3.5 text-xs text-slate-600">
                  <span>
                    Page <strong>{pagination.page}</strong> of{" "}
                    <strong>{pagination.totalPages}</strong> ({pagination.total}{" "}
                    results)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft size={14} /> Prev
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(pagination.totalPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Detailed Student Scorecard Modal */}
      {selectedRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Student Result Scorecard
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedRow.fullName} &bull; {selectedRow.examTitle}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedRow.attemptId)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download size={13} /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRow(null);
                    setScorecard(null);
                  }}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingCard ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading detailed scorecard...
                </div>
              ) : !scorecard ? (
                <div className="py-12 text-center text-sm text-rose-600">
                  Unable to load scorecard details.
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Marks
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-slate-900">
                        {scorecard.summary?.obtainedMarks ?? 0}/
                        {scorecard.summary?.totalMarks ?? 0}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Percentage
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-blue-700">
                        {Number(scorecard.summary?.percentage ?? 0).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Time Taken
                      </p>
                      <p className="mt-0.5 text-lg font-bold text-slate-900">
                        {scorecard.summary?.timeTaken ?? 0} min
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-slate-400">
                        Result
                      </p>
                      <p
                        className={`mt-0.5 text-lg font-bold ${
                          selectedRow.passed ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {selectedRow.passed ? "PASS" : "FAIL"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-800">
                      Question-by-Question Review (
                      {scorecard.questions?.length || 0})
                    </h4>
                    {(scorecard.questions || []).map((q, idx) => {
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

export default Results;
