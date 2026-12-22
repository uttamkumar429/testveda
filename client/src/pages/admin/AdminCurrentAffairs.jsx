import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Languages,
  Newspaper,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import studentHubService from "../../services/studentHubService";

const CATEGORIES = [
  "National",
  "Bihar",
  "International",
  "Economy",
  "Sports",
  "Science & Tech",
  "Polity",
  "Awards",
];

const INITIAL_FORM = {
  title: "",
  titleHindi: "",
  category: "National",
  date: new Date().toISOString().slice(0, 10),
  summary: "",
  summaryHindi: "",
  quizQuestion: "",
  quizQuestionHindi: "",
  optA: "",
  optB: "",
  optC: "",
  optD: "",
  optAHindi: "",
  optBHindi: "",
  optCHindi: "",
  optDHindi: "",
  quizAnswerIndex: 0,
  quizExplanation: "",
  quizExplanationHindi: "",
};

function AdminCurrentAffairs() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  // Bulk Excel Import state
  const fileInputRef = useRef(null);
  const [excelFile, setExcelFile] = useState(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  const loadItems = async () => {
    try {
      setLoading(true);
      const list = await studentHubService.getCurrentAffairs();
      setItems(list);
    } catch {
      toast.error("Failed to load current affairs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      const response = await studentHubService.downloadCurrentAffairsTemplate();
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "AbhyasVeda-current-affairs-template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Excel template downloaded!");
    } catch {
      toast.error("Failed to download template.");
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setImportResult(null);
    if (!file) {
      setExcelFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      toast.error("Please select a valid .xlsx Excel file.");
      e.target.value = "";
      setExcelFile(null);
      return;
    }
    setExcelFile(file);
  };

  const handleBulkImport = async () => {
    if (!excelFile) {
      toast.error("Please choose an Excel (.xlsx) file first.");
      return;
    }

    try {
      setImporting(true);
      setImportResult(null);
      const res = await studentHubService.bulkImportCurrentAffairs(excelFile);
      const payload = res?.data || {};
      setImportResult(payload);
      toast.success(
        res?.message || `${payload.importedCount || 0} current affairs imported!`
      );
      setExcelFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      loadItems();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Bulk import failed. Check your Excel file."
      );
    } finally {
      setImporting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const hasTitle = form.title.trim() || form.titleHindi.trim();
    const hasSummary = form.summary.trim() || form.summaryHindi.trim();
    if (!hasTitle || !hasSummary) {
      toast.error("Title and summary are required (English and/or Hindi).");
      return;
    }

    const quizOptions = [form.optA, form.optB, form.optC, form.optD]
      .map((s) => s.trim())
      .filter(Boolean);

    const quizOptionsHindi = [
      form.optAHindi,
      form.optBHindi,
      form.optCHindi,
      form.optDHindi,
    ]
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      setSubmitting(true);
      await studentHubService.createCurrentAffair({
        title: form.title.trim(),
        titleHindi: form.titleHindi.trim(),
        category: form.category,
        date: form.date,
        summary: form.summary.trim(),
        summaryHindi: form.summaryHindi.trim(),
        quizQuestion: form.quizQuestion.trim(),
        quizQuestionHindi: form.quizQuestionHindi.trim(),
        quizOptions: quizOptions.length === 4 ? quizOptions : [],
        quizOptionsHindi: quizOptionsHindi.length === 4 ? quizOptionsHindi : [],
        quizAnswerIndex: Number(form.quizAnswerIndex),
        quizExplanation: form.quizExplanation.trim(),
        quizExplanationHindi: form.quizExplanationHindi.trim(),
      });
      toast.success("Bilingual Current Affair published!");
      setForm(INITIAL_FORM);
      loadItems();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to publish.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await studentHubService.deleteCurrentAffair(id);
      setItems((prev) => prev.filter((i) => i._id !== id));
      toast.success("Deleted successfully.");
    } catch {
      toast.error("Failed to delete item.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Manage Current Affairs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Publish daily bilingual news updates (English &amp; à¤¹à¤¿à¤‚à¤¦à¥€) manually or
            bulk import from Excel (.xlsx).
          </p>
        </div>

        {/* Bulk Excel Import Card */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/60 via-white to-blue-50/40 p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <FileSpreadsheet size={20} className="text-emerald-600" />
                Bulk Import via Excel (.xlsx)
              </h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Upload one Excel sheet with multiple categories, dates, bilingual
                headlines/summaries, and quick quizzes â€” every row automatically maps
                to its exact field.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              disabled={downloadingTemplate}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50 sm:text-sm"
            >
              <Download size={16} />
              {downloadingTemplate ? "Downloading..." : "Download Template"}
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-emerald-300 bg-white px-4 py-3 text-sm transition hover:border-emerald-500 hover:bg-emerald-50/30">
              <Upload size={18} className="shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-800">
                  {excelFile ? excelFile.name : "Choose Excel (.xlsx) file to upload"}
                </p>
                <p className="text-xs text-slate-500">
                  {excelFile
                    ? `${(excelFile.size / 1024).toFixed(1)} KB ready to import`
                    : "Max 5 MB â€¢ Supports English + à¤¹à¤¿à¤‚à¤¦à¥€ columns & optional quiz"}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleBulkImport}
              disabled={!excelFile || importing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={16} />
              {importing ? "Importing..." : "Upload & Import"}
            </button>
          </div>

          {importResult ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 size={16} />
                  Imported: {importResult.importedCount || 0}
                </span>
                <span className="text-slate-500">
                  Total Rows: {importResult.totalRows || 0}
                </span>
                {importResult.failedCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-red-600">
                    <AlertCircle size={16} />
                    Failed: {importResult.failedCount}
                  </span>
                ) : null}
              </div>

              {Array.isArray(importResult.errors) && importResult.errors.length > 0 ? (
                <ul className="mt-3 max-h-36 space-y-1 overflow-y-auto rounded-lg bg-red-50 p-3 text-xs text-red-700">
                  {importResult.errors.map((err, idx) => (
                    <li key={idx}>
                      <strong>Row {err.row}:</strong> {err.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Publish Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Plus size={18} className="text-blue-600" />
              Publish New Bilingual Update
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Languages size={14} />
              English + à¤¹à¤¿à¤‚à¤¦à¥€ Supported
            </span>
          </div>

          {/* Category & Date */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Date
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* English & Hindi Content Side by Side */}
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* ENGLISH PANEL */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  English
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Headline / Title (English)
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., RBI keeps Repo Rate unchanged at 6.5%"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Summary / Key Points (English)
                </label>
                <textarea
                  rows={4}
                  value={form.summary}
                  onChange={(e) =>
                    setForm({ ...form, summary: e.target.value })
                  }
                  placeholder="Write concise exam-relevant bullet points..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* HINDI PANEL */}
            <div className="rounded-xl border border-orange-100 bg-orange-50/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-white">
                  à¤¹à¤¿à¤‚à¤¦à¥€ (Hindi)
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  à¤¶à¥€à¤°à¥à¤·à¤• / Headline (à¤¹à¤¿à¤‚à¤¦à¥€ à¤®à¥‡à¤‚)
                </label>
                <input
                  type="text"
                  value={form.titleHindi}
                  onChange={(e) =>
                    setForm({ ...form, titleHindi: e.target.value })
                  }
                  placeholder="à¤‰à¤¦à¤¾. RBI à¤¨à¥‡ à¤°à¥‡à¤ªà¥‹ à¤°à¥‡à¤Ÿ à¤•à¥‹ 6.5% à¤ªà¤° à¤…à¤ªà¤°à¤¿à¤µà¤°à¥à¤¤à¤¿à¤¤ à¤°à¤–à¤¾"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  à¤®à¥à¤–à¥à¤¯ à¤¬à¤¿à¤‚à¤¦à¥ / Summary (à¤¹à¤¿à¤‚à¤¦à¥€ à¤®à¥‡à¤‚)
                </label>
                <textarea
                  rows={4}
                  value={form.summaryHindi}
                  onChange={(e) =>
                    setForm({ ...form, summaryHindi: e.target.value })
                  }
                  placeholder="à¤ªà¤°à¥€à¤•à¥à¤·à¤¾ à¤•à¥‡ à¤²à¤¿à¤ à¤®à¤¹à¤¤à¥à¤µà¤ªà¥‚à¤°à¥à¤£ à¤®à¥à¤–à¥à¤¯ à¤¬à¤¿à¤‚à¤¦à¥ à¤¹à¤¿à¤‚à¤¦à¥€ à¤®à¥‡à¤‚ à¤²à¤¿à¤–à¥‡à¤‚..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Optional Bilingual Quick Quiz */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Optional: 1-Question Quick Quiz (English &amp; à¤¹à¤¿à¤‚à¤¦à¥€)
            </p>

            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* English Quiz */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-blue-700">English Quiz</p>
                <input
                  type="text"
                  value={form.quizQuestion}
                  onChange={(e) =>
                    setForm({ ...form, quizQuestion: e.target.value })
                  }
                  placeholder="Quiz question in English (optional)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {["optA", "optB", "optC", "optD"].map((field, idx) => (
                    <input
                      key={field}
                      type="text"
                      value={form[field]}
                      onChange={(e) =>
                        setForm({ ...form, [field]: e.target.value })
                      }
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  ))}
                </div>
                <input
                  type="text"
                  value={form.quizExplanation}
                  onChange={(e) =>
                    setForm({ ...form, quizExplanation: e.target.value })
                  }
                  placeholder="Short explanation in English (optional)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              {/* Hindi Quiz */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-orange-600">à¤¹à¤¿à¤‚à¤¦à¥€ à¤•à¥à¤µà¤¿à¤œà¤¼</p>
                <input
                  type="text"
                  value={form.quizQuestionHindi}
                  onChange={(e) =>
                    setForm({ ...form, quizQuestionHindi: e.target.value })
                  }
                  placeholder="à¤•à¥à¤µà¤¿à¤œà¤¼ à¤ªà¥à¤°à¤¶à¥à¤¨ à¤¹à¤¿à¤‚à¤¦à¥€ à¤®à¥‡à¤‚ (à¤µà¥ˆà¤•à¤²à¥à¤ªà¤¿à¤•)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {["optAHindi", "optBHindi", "optCHindi", "optDHindi"].map(
                    (field, idx) => (
                      <input
                        key={field}
                        type="text"
                        value={form[field]}
                        onChange={(e) =>
                          setForm({ ...form, [field]: e.target.value })
                        }
                        placeholder={`à¤µà¤¿à¤•à¤²à¥à¤ª ${String.fromCharCode(65 + idx)}`}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    )
                  )}
                </div>
                <input
                  type="text"
                  value={form.quizExplanationHindi}
                  onChange={(e) =>
                    setForm({ ...form, quizExplanationHindi: e.target.value })
                  }
                  placeholder="à¤¸à¤‚à¤•à¥à¤·à¤¿à¤ªà¥à¤¤ à¤µà¥à¤¯à¤¾à¤–à¥à¤¯à¤¾ à¤¹à¤¿à¤‚à¤¦à¥€ à¤®à¥‡à¤‚ (à¤µà¥ˆà¤•à¤²à¥à¤ªà¤¿à¤•)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-3 max-w-xs">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Correct Option (applies to both languages)
              </label>
              <select
                value={form.quizAnswerIndex}
                onChange={(e) =>
                  setForm({ ...form, quizAnswerIndex: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus size={16} />
            {submitting ? "Publishing..." : "Publish Current Affair"}
          </button>
        </form>

        {/* Published List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Published Updates ({items.length})
          </h2>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading...</p>
          ) : items.length === 0 ? (
            <div className="mt-6 text-center text-slate-500">
              <Newspaper size={32} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm">No current affairs published yet.</p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {items.map((item) => (
                <div
                  key={item._id}
                  className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
                        {item.category}
                      </span>
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        English
                      </span>
                      {item.titleHindi || item.summaryHindi ? (
                        <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] font-semibold text-orange-700">
                          à¤¹à¤¿à¤‚à¤¦à¥€
                        </span>
                      ) : null}
                      <span className="text-slate-400">
                        {new Date(item.date || item.createdAt).toLocaleDateString(
                          "en-IN"
                        )}
                      </span>
                    </div>
                    <h3 className="mt-1 font-bold text-slate-900">
                      {item.title}
                    </h3>
                    {item.titleHindi && item.titleHindi !== item.title ? (
                      <p className="mt-0.5 text-sm font-semibold text-orange-700">
                        {item.titleHindi}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                      {item.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(item._id)}
                    className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default AdminCurrentAffairs;

