import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Layers,
  Plus,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  X,
  Crown,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import testSeriesService from "../../services/testSeriesService";
import { EXAM_PREFERENCE_GROUPS } from "../../constants/examPreferences";

const TEST_TYPES = [
  "Full Length",
  "Subject Wise",
  "Sectional",
  "Previous Year",
  "Mini Mock",
];

const INITIAL_FORM = {
  title: "",
  examCategory: "SSC - CGL",
  description: "",
  language: "Hindi & English",
  level: "Exam Level",
  badge: "Exam Oriented",
  isPaid: true,
  isPublished: true,
  tests: [],
};

function AdminTestSeries() {
  const [seriesList, setSeriesList] = useState([]);
  const [snapshots, setSnapshots] = useState([]);
  const [usedBySeries, setUsedBySeries] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedSnapId, setSelectedSnapId] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await testSeriesService.adminGetAllSeries();
      setSeriesList(data.items || []);
      setSnapshots(data.availableSnapshots || []);
      setUsedBySeries(data.usedBySeries || {});
    } catch {
      toast.error("Failed to load test series.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Prevent attaching a test already used in another series or already in this form
  const selectableSnapshots = useMemo(() => {
    const currentFormIds = new Set(form.tests.map((t) => String(t.snapshotId)));
    return snapshots.filter((snap) => {
      const sid = String(snap._id);
      if (currentFormIds.has(sid)) return false;
      const used = usedBySeries[sid];
      if (used && used.seriesId !== editingId) return false;
      return true;
    });
  }, [snapshots, form.tests, usedBySeries, editingId]);

  const handleAddTest = () => {
    if (!selectedSnapId) {
      toast.error("Select a published test first.");
      return;
    }
    if (form.tests.some((t) => t.snapshotId === selectedSnapId)) {
      toast.info("This test is already added to the series.");
      return;
    }
    const snap = snapshots.find((s) => s._id === selectedSnapId);
    const nextOrder = form.tests.length + 1;
    setForm((prev) => ({
      ...prev,
      tests: [
        ...prev.tests,
        {
          snapshotId: selectedSnapId,
          order: nextOrder,
          label: `Mock ${String(nextOrder).padStart(2, "0")}`,
          testType: "Full Length",
          _title: snap?.title || "Mock Test",
        },
      ],
    }));
    setSelectedSnapId("");
  };

  const handleRemoveTest = (idx) => {
    setForm((prev) => ({
      ...prev,
      tests: prev.tests
        .filter((_, i) => i !== idx)
        .map((t, i) => ({ ...t, order: i + 1 })),
    }));
  };

  const handleMoveTest = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= form.tests.length) return;
    setForm((prev) => {
      const copy = [...prev.tests];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return {
        ...prev,
        tests: copy.map((t, i) => ({ ...t, order: i + 1 })),
      };
    });
  };

  const handleUpdateTestField = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      tests: prev.tests.map((t, i) =>
        i === idx ? { ...t, [field]: val } : t
      ),
    }));
  };

  const handleEdit = (series) => {
    setEditingId(series._id);
    setForm({
      title: series.title || "",
      examCategory: series.examCategory || "SSC - CGL",
      description: series.description || "",
      language: series.language || "Hindi & English",
      level: series.level || "Exam Level",
      badge: series.badge || "Exam Oriented",
      isPaid: Boolean(series.isPaid),
      isPublished: Boolean(series.isPublished),
      tests: (series.tests || [])
        .filter((t) => Boolean(t.snapshotId))
        .map((t, idx) => ({
          snapshotId: t.snapshotId._id || t.snapshotId,
          order: t.order || idx + 1,
          label: t.label || `Mock ${String(idx + 1).padStart(2, "0")}`,
          testType: t.testType || "Full Length",
          _title: t.snapshotId.title || "Mock Test",
        })),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReset = () => {
    setEditingId("");
    setForm(INITIAL_FORM);
    setSelectedSnapId("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Please enter a Test Series title.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      examCategory: form.examCategory,
      description: form.description.trim(),
      language: form.language,
      level: form.level,
      badge: form.badge.trim() || "Exam Oriented",
      isPaid: Boolean(form.isPaid),
      isPublished: form.isPublished,
      tests: form.tests.map((t, i) => ({
        snapshotId: t.snapshotId,
        order: i + 1,
        label: t.label,
        testType: t.testType,
      })),
    };

    try {
      setSaving(true);
      if (editingId) {
        await testSeriesService.adminUpdateSeries(editingId, payload);
        toast.success("Test Series updated!");
      } else {
        await testSeriesService.adminCreateSeries(payload);
        toast.success("Test Series created!");
      }
      handleReset();
      await loadData();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to save series.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (series) => {
    try {
      await testSeriesService.adminUpdateSeries(series._id, {
        isPublished: !series.isPublished,
      });
      toast.success(
        series.isPublished ? "Moved to Draft." : "Test Series published!"
      );
      await loadData();
    } catch {
      toast.error("Failed to update status.");
    }
  };

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Delete this Test Series? (Individual tests will NOT be deleted)"
      )
    ) {
      return;
    }
    try {
      await testSeriesService.adminDeleteSeries(id);
      toast.success("Test Series deleted.");
      await loadData();
    } catch {
      toast.error("Failed to delete Test Series.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Layers className="text-blue-600" size={26} />
            <span>Manage Test Series</span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Bundle published mock tests into exam-oriented Test Series. Tests
            attached here are automatically hidden from the Free Mock Tests
            section to prevent overlap.
          </p>
        </div>

        {/* Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit Test Series" : "Create New Test Series"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <X size={14} /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Series Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g., SSC CGL 2026 Tier-1 Full Mock Test Series"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Target Exam Category *
              </label>
              <select
                value={form.examCategory}
                onChange={(e) =>
                  setForm((p) => ({ ...p, examCategory: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              >
                {EXAM_PREFERENCE_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Language
              </label>
              <select
                value={form.language}
                onChange={(e) =>
                  setForm((p) => ({ ...p, language: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              >
                <option value="Hindi & English">Hindi & English (Bilingual)</option>
                <option value="Hindi">Hindi Only</option>
                <option value="English">English Only</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Highlight Badge
              </label>
              <input
                type="text"
                value={form.badge}
                onChange={(e) =>
                  setForm((p) => ({ ...p, badge: e.target.value }))
                }
                placeholder="e.g., Exam Oriented, Latest Pattern, Ranker Series"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Short exam-oriented summary (e.g., Includes 100Q Full-Length Mocks + Subject-wise Sets with detailed Hindi/English solutions)..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {/* Attach Published Tests */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="block text-xs font-semibold text-slate-700">
              Add Published Mock Tests to This Series (Unused Tests Only)
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select
                value={selectedSnapId}
                onChange={(e) => setSelectedSnapId(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
              >
                <option value="">-- Select an unused published test --</option>
                {selectableSnapshots.map((snap) => (
                  <option key={snap._id} value={snap._id}>
                    {snap.title} ({snap.totalQuestions} Qs, {snap.duration}m
                    {snap.targetExam ? ` • ${snap.targetExam}` : ""})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddTest}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Plus size={16} /> Add Test
              </button>
            </div>

            {form.tests.length > 0 && (
              <div className="mt-3 space-y-2">
                {form.tests.map((t, idx) => (
                  <div
                    key={t.snapshotId}
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                  >
                    <span className="font-bold text-slate-500">#{idx + 1}</span>
                    {form.isPaid && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          idx === 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {idx === 0 ? "FREE DEMO" : "PASS LOCKED"}
                      </span>
                    )}
                    <span className="min-w-[140px] flex-1 font-semibold text-slate-800">
                      {t._title}
                    </span>
                    <input
                      type="text"
                      value={t.label}
                      onChange={(e) =>
                        handleUpdateTestField(idx, "label", e.target.value)
                      }
                      placeholder="Label (e.g., Accountancy Mock 01)"
                      className="w-40 rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-blue-500"
                    />
                    <select
                      value={t.testType}
                      onChange={(e) =>
                        handleUpdateTestField(idx, "testType", e.target.value)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none"
                    >
                      {TEST_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleMoveTest(idx, -1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveTest(idx, 1)}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTest(idx)}
                      className="rounded p-1 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-amber-800">
                <input
                  type="checkbox"
                  checked={form.isPaid}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isPaid: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-amber-600"
                />
                <span>Paid Series (Mock #1 Free Demo, Mock #2+ Pass Locked)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isPublished: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Publish immediately for students</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Plus size={16} />
              <span>
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Test Series"
                  : "Create Test Series"}
              </span>
            </button>
          </div>
        </form>

        {/* Existing Series List */}
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            All Test Series ({seriesList.length})
          </h2>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading test series...
            </div>
          ) : seriesList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No Test Series created yet. Create your first exam-oriented series above!
            </div>
          ) : (
            seriesList.map((series) => (
              <div
                key={series._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {series.examCategory}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                        series.isPaid
                          ? "bg-amber-50 text-amber-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {series.isPaid && <Crown size={12} />}
                      {series.isPaid ? "Paid (1 Free Demo)" : "Free Series"}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        series.isPublished
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {series.isPublished ? "Published" : "Draft"}
                    </span>
                    <span className="text-xs text-slate-500">
                      {(series.tests || []).length} Mock Tests • {series.language}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {series.title}
                  </h3>
                  {series.description && (
                    <p className="text-xs text-slate-500">{series.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(series)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {series.isPublished ? (
                      <>
                        <EyeOff size={14} /> Unpublish
                      </>
                    ) : (
                      <>
                        <Eye size={14} /> Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(series)}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(series._id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default AdminTestSeries;
