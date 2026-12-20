import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  Layers,
  ListPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import { EXAM_PREFERENCE_GROUPS } from "../../constants/examPreferences";
import { toastService } from "../../lib/toast";
import adminPYQService from "../../services/adminPYQService";

const currentYear = new Date().getFullYear();

const emptyQuestion = () => ({
  question: "",
  optionA: "",
  optionB: "",
  optionC: "",
  optionD: "",
  correctAnswer: "A",
  questionHindi: "",
  optionAHindi: "",
  optionBHindi: "",
  optionCHindi: "",
  optionDHindi: "",
  marks: 1,
  negativeMarks: 0.25,
  explanation: "",
  explanationHindi: "",
});

const blankForm = {
  examName: "",
  year: currentYear,
  paperName: "",
  subject: "",
  description: "",
  file: null,
};

function PYQ() {
  const [form, setForm] = useState(blankForm);
  const [questionMode, setQuestionMode] = useState("builder"); // builder | json
  const [questionsList, setQuestionsList] = useState([]);
  const [jsonQuestions, setJsonQuestions] = useState("[]");

  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterExam, setFilterExam] = useState("");
  const [filterYear, setFilterYear] = useState("");

  const loadPYQs = async () => {
    try {
      setLoadingList(true);
      const response = await adminPYQService.getPYQs();
      const data = response.data?.data ?? response.data ?? [];
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Unable to load PYQ papers."
      );
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadPYQs();
  }, []);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    setForm((prev) => ({ ...prev, file: e.target.files?.[0] || null }));
  };

  const addQuestionRow = () => {
    setQuestionsList((prev) => [...prev, emptyQuestion()]);
  };

  const updateQuestionRow = (index, field, value) => {
    setQuestionsList((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, [field]: value } : q))
    );
  };

  const removeQuestionRow = (index) => {
    setQuestionsList((prev) => prev.filter((_, idx) => idx !== index));
  };

  const switchQuestionMode = (mode) => {
    if (mode === questionMode) return;
    if (mode === "json") {
      setJsonQuestions(JSON.stringify(questionsList, null, 2));
    } else {
      try {
        const parsed = JSON.parse(jsonQuestions || "[]");
        if (Array.isArray(parsed)) {
          setQuestionsList(parsed);
        } else {
          toastService.error("JSON must be an array of questions.");
          return;
        }
      } catch {
        toastService.error("Invalid JSON format. Fix it before switching.");
        return;
      }
    }
    setQuestionMode(mode);
  };

  const resetForm = () => {
    setForm(blankForm);
    setQuestionsList([]);
    setJsonQuestions("[]");
    setQuestionMode("builder");
    setEditingId(null);
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setForm({
      examName: item.examName || "",
      year: item.year || currentYear,
      paperName: item.paperName || "",
      subject: item.subject || "",
      description: item.description || "",
      file: null,
    });
    const qs = Array.isArray(item.questions) ? item.questions : [];
    setQuestionsList(qs);
    setJsonQuestions(JSON.stringify(qs, null, 2));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.examName || !form.paperName.trim() || !form.subject.trim()) {
      toastService.error("Target Exam, Paper Name, and Subject are required.");
      return;
    }

    if (!editingId && !form.file) {
      toastService.error("Please upload the PYQ PDF file.");
      return;
    }

    let finalQuestions = [];
    if (questionMode === "json") {
      try {
        const parsed = JSON.parse(jsonQuestions.trim() || "[]");
        if (!Array.isArray(parsed)) {
          toastService.error("Questions JSON must be an array.");
          return;
        }
        finalQuestions = parsed;
      } catch {
        toastService.error("Questions JSON is not valid JSON.");
        return;
      }
    } else {
      finalQuestions = questionsList.filter((q) => q.question?.trim());
    }

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append("examName", form.examName.trim());
      formData.append("year", String(form.year));
      formData.append("paperName", form.paperName.trim());
      formData.append("subject", form.subject.trim());
      formData.append("description", form.description.trim());
      formData.append("questions", JSON.stringify(finalQuestions));
      if (form.file) {
        formData.append("file", form.file);
      }

      if (editingId) {
        await adminPYQService.updatePYQ(editingId, formData);
        toastService.success("PYQ paper updated successfully.");
      } else {
        await adminPYQService.createPYQ(formData);
        toastService.success(
          `PYQ uploaded & students targeting ${form.examName} notified!`
        );
      }

      resetForm();
      await loadPYQs();
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Unable to save PYQ."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (
      !window.confirm(
        `Delete "${item.examName} ${item.year} — ${item.paperName}"?`
      )
    ) {
      return;
    }
    try {
      await adminPYQService.deletePYQ(item._id);
      if (editingId === item._id) resetForm();
      toastService.success("PYQ deleted successfully.");
      await loadPYQs();
    } catch (error) {
      toastService.error(
        error.response?.data?.message || "Unable to delete PYQ."
      );
    }
  };

  const uniqueExams = useMemo(
    () => Array.from(new Set(items.map((i) => i.examName).filter(Boolean))),
    [items]
  );

  const uniqueYears = useMemo(
    () =>
      Array.from(new Set(items.map((i) => i.year).filter(Boolean))).sort(
        (a, b) => b - a
      ),
    [items]
  );

  const totalQuestions = useMemo(
    () => items.reduce((sum, i) => sum + (i.questions?.length || 0), 0),
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterExam && item.examName !== filterExam) return false;
      if (filterYear && String(item.year) !== String(filterYear)) return false;
      if (q) {
        const hay = `${item.examName} ${item.paperName} ${item.subject} ${item.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterExam, filterYear, searchQuery]);

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        {/* Header + Stats */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <FileText size={14} />
              <span>Previous Year Question Papers</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              PYQ Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Upload official Previous Year Paper PDFs mapped directly to Student Exam Preferences, with optional interactive practice questions.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 px-4 py-2.5 text-center">
              <p className="text-xl font-bold text-slate-900">{items.length}</p>
              <p className="text-[11px] font-medium text-slate-500">Papers</p>
            </div>
            <div className="rounded-xl bg-blue-50 px-4 py-2.5 text-center">
              <p className="text-xl font-bold text-blue-700">
                {uniqueExams.length}
              </p>
              <p className="text-[11px] font-medium text-blue-600">Exams</p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-center">
              <p className="text-xl font-bold text-emerald-700">
                {totalQuestions}
              </p>
              <p className="text-[11px] font-medium text-emerald-600">
                Practice Qs
              </p>
            </div>
          </div>
        </div>

        {/* Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit PYQ Paper" : "Upload New PYQ Paper"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <X size={14} /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Target Exam *
              </label>
              <select
                required
                name="examName"
                value={form.examName}
                onChange={handleFieldChange}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Select Target Exam...</option>
                {EXAM_PREFERENCE_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {(group.options || []).map((exam) => (
                      <option key={exam} value={exam}>
                        {exam}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Exam Year *
              </label>
              <input
                required
                name="year"
                type="number"
                min={1990}
                max={currentYear + 1}
                value={form.year}
                onChange={handleFieldChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Paper / Shift Name *
              </label>
              <input
                required
                name="paperName"
                placeholder="e.g., Prelims Shift-1 Official Paper"
                value={form.paperName}
                onChange={handleFieldChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Subject / Paper Type *
              </label>
              <input
                required
                name="subject"
                placeholder="e.g., Full Paper / General Studies / Maths"
                value={form.subject}
                onChange={handleFieldChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Description (Optional)
              </label>
              <textarea
                name="description"
                rows={2}
                placeholder="Brief details about this paper (e.g., 100 Questions, Official Answer Key included)"
                value={form.description}
                onChange={handleFieldChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* PDF Upload Box */}
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                PYQ Paper PDF {editingId ? "(Optional — leave empty to keep existing PDF)" : "*"}
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50/30">
                <UploadCloud size={26} className="text-blue-600" />
                <span className="mt-2 text-sm font-semibold text-slate-700">
                  {form.file
                    ? form.file.name
                    : "Click to select PDF paper (max 20 MB)"}
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  Only valid PDF files are accepted
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Optional Interactive Questions Section */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Interactive Practice Questions (Optional)
                </h3>
                <p className="text-xs text-slate-500">
                  Leave empty for PDF-only PYQ upload, or add MCQ questions so students can practice interactively.
                </p>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => switchQuestionMode("builder")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    questionMode === "builder"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <ListPlus size={13} /> Visual Builder ({questionsList.length})
                </button>
                <button
                  type="button"
                  onClick={() => switchQuestionMode("json")}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                    questionMode === "json"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Code2 size={13} /> Bulk JSON
                </button>
              </div>
            </div>

            {questionMode === "builder" ? (
              <div className="mt-4 space-y-4">
                {questionsList.map((q, idx) => (
                  <div
                    key={idx}
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-700">
                        Question #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeQuestionRow(idx)}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <input
                        placeholder="Question (English) *"
                        value={q.question}
                        onChange={(e) =>
                          updateQuestionRow(idx, "question", e.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                      <input
                        placeholder="Question (Hindi — Optional)"
                        value={q.questionHindi || ""}
                        onChange={(e) =>
                          updateQuestionRow(idx, "questionHindi", e.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                      {["A", "B", "C", "D"].map((opt) => (
                        <input
                          key={opt}
                          placeholder={`Option ${opt} (English) *`}
                          value={q[`option${opt}`] || ""}
                          onChange={(e) =>
                            updateQuestionRow(idx, `option${opt}`, e.target.value)
                          }
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                        />
                      ))}
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-slate-600">
                          Answer:
                        </label>
                        <select
                          value={q.correctAnswer || "A"}
                          onChange={(e) =>
                            updateQuestionRow(idx, "correctAnswer", e.target.value)
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                        >
                          <option value="A">A</option>
                          <option value="B">B</option>
                          <option value="C">C</option>
                          <option value="D">D</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          step={0.5}
                          placeholder="Marks"
                          value={q.marks ?? 1}
                          onChange={(e) =>
                            updateQuestionRow(idx, "marks", e.target.value)
                          }
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          step={0.25}
                          placeholder="Neg"
                          value={q.negativeMarks ?? 0.25}
                          onChange={(e) =>
                            updateQuestionRow(idx, "negativeMarks", e.target.value)
                          }
                          className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                      <input
                        placeholder="Explanation (Optional)"
                        value={q.explanation || ""}
                        onChange={(e) =>
                          updateQuestionRow(idx, "explanation", e.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addQuestionRow}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-blue-300 bg-white px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                >
                  <Plus size={14} /> Add Practice Question
                </button>
              </div>
            ) : (
              <textarea
                rows={7}
                value={jsonQuestions}
                onChange={(e) => setJsonQuestions(e.target.value)}
                className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs text-slate-800 outline-none focus:border-blue-500"
                placeholder='[{"question":"...","optionA":"...","optionB":"...","optionC":"...","optionD":"...","correctAnswer":"A","marks":1,"negativeMarks":0.25,"explanation":""}]'
              />
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
          >
            <UploadCloud size={17} />
            <span>
              {saving
                ? editingId
                  ? "Updating PYQ..."
                  : "Uploading PYQ..."
                : editingId
                  ? "Update PYQ Paper"
                  : "Publish PYQ Paper"}
            </span>
          </button>
        </form>

        {/* Search & Filters + Existing PYQ List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Published PYQ Papers ({filteredItems.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search papers..."
                  className="w-48 rounded-xl border border-slate-300 py-1.5 pr-3 pl-9 text-xs outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={filterExam}
                onChange={(e) => setFilterExam(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="">All Exams</option>
                {uniqueExams.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>

              <select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="">All Years</option>
                {uniqueYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingList ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-20 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center">
              <Layers size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-700">
                No PYQ papers found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Upload your first Previous Year Question Paper using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => (
                <div
                  key={item._id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:bg-slate-50/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                        {item.examName}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {item.year}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <BookOpen size={11} />
                        {item.questions?.length || 0} Qs
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {item.paperName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.subject}
                      {item.pdfOriginalName ? ` • ${item.pdfOriginalName}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.pdfViewUrl && (
                      <a
                        href={item.pdfViewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink size={13} /> View PDF
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default PYQ;
