import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Newspaper, Plus, Trash2 } from "lucide-react";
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
  category: "National",
  date: new Date().toISOString().slice(0, 10),
  summary: "",
  quizQuestion: "",
  optA: "",
  optB: "",
  optC: "",
  optD: "",
  quizAnswerIndex: 0,
  quizExplanation: "",
};

function AdminCurrentAffairs() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) {
      toast.error("Title and summary are required.");
      return;
    }

    const quizOptions = [form.optA, form.optB, form.optC, form.optD]
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      setSubmitting(true);
      await studentHubService.createCurrentAffair({
        title: form.title.trim(),
        category: form.category,
        date: form.date,
        summary: form.summary.trim(),
        quizQuestion: form.quizQuestion.trim(),
        quizOptions: quizOptions.length === 4 ? quizOptions : [],
        quizAnswerIndex: Number(form.quizAnswerIndex),
        quizExplanation: form.quizExplanation.trim(),
      });
      toast.success("Current affair published!");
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
            Publish daily exam-focused news updates with optional quick quizzes
            for students.
          </p>
        </div>

        {/* Publish Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Plus size={18} className="text-blue-600" />
            Publish New Update
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Headline / Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., RBI keeps Repo Rate unchanged at 6.5%"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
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
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Summary / Key Points *
            </label>
            <textarea
              rows={3}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Write concise exam-relevant bullet points..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Optional Quick Quiz */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Optional: 1-Question Quick Quiz
            </p>
            <input
              type="text"
              value={form.quizQuestion}
              onChange={(e) =>
                setForm({ ...form, quizQuestion: e.target.value })
              }
              placeholder="Quiz question (optional)"
              className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={form.quizAnswerIndex}
                onChange={(e) =>
                  setForm({ ...form, quizAnswerIndex: Number(e.target.value) })
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <input
                type="text"
                value={form.quizExplanation}
                onChange={(e) =>
                  setForm({ ...form, quizExplanation: e.target.value })
                }
                placeholder="Short explanation (optional)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
              />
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
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
                        {item.category}
                      </span>
                      <span className="text-slate-400">
                        {new Date(item.date || item.createdAt).toLocaleDateString(
                          "en-IN"
                        )}
                      </span>
                    </div>
                    <h3 className="mt-1 font-bold text-slate-900">
                      {item.title}
                    </h3>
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
