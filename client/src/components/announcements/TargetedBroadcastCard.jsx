import { useState } from "react";
import { BellRing, Check, Send } from "lucide-react";
import { toast } from "sonner";
import notificationService from "../../services/notificationService";
import { EXAM_PREFERENCE_GROUPS } from "../../constants/examPreferences";

const getGroupOptions = (keyword) => {
  const group = EXAM_PREFERENCE_GROUPS.find((g) =>
    g.label.toLowerCase().includes(keyword.toLowerCase())
  );
  return group ? group.options : [];
};

const QUICK_LINKS = [
  { label: "No Link", value: "" },
  { label: "Mock Tests Page", value: "/student/mock-tests" },
  { label: "Test Series Page", value: "/student/test-series" },
  { label: "Study Notes Page", value: "/student/study-materials" },
  { label: "Daily Current Affairs", value: "/student/current-affairs" },
];

function TargetedBroadcastCard() {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({
    title: "",
    message: "",
    type: "ANNOUNCEMENT",
    priority: "IMPORTANT",
    actionUrl: "/student/mock-tests",
    examCategories: ["ALL"],
  });

  const sscOptions = getGroupOptions("SSC");
  const railwayOptions = getGroupOptions("Railway");
  const biharOptions = getGroupOptions("Bihar");

  const toggleGroup = (options) => {
    setForm((prev) => {
      const cleaned = prev.examCategories.filter((c) => c !== "ALL");
      const allSelected = options.every((o) => cleaned.includes(o));
      return {
        ...prev,
        examCategories: allSelected
          ? cleaned.filter((c) => !options.includes(c))
          : Array.from(new Set([...cleaned, ...options])),
      };
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      toast.error("Title and message are required.");
      return;
    }
    if (form.examCategories.length === 0) {
      toast.error("Select at least one exam group or All Students.");
      return;
    }

    try {
      setSending(true);
      const res = await notificationService.sendAdminBroadcast({
        title: form.title.trim(),
        message: form.message.trim(),
        type: form.type,
        priority: form.priority,
        actionUrl: form.actionUrl.trim(),
        examCategories: form.examCategories,
      });
      toast.success(res?.message || "Targeted notification sent!");
      setForm({
        title: "",
        message: "",
        type: "ANNOUNCEMENT",
        priority: "IMPORTANT",
        actionUrl: "/student/mock-tests",
        examCategories: ["ALL"],
      });
      setOpen(false);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to send broadcast."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/70 p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-2.5 text-white">
            <BellRing size={20} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Instant Exam-Targeted Notification Broadcast
            </h2>
            <p className="text-xs text-slate-600">
              Send urgent / exam-specific bell alerts directly to SSC, Railway,
              or Bihar exam students with a 1-click deep link.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 sm:text-sm"
        >
          <Send size={15} />
          {open ? "Close Panel" : "Send Targeted Alert"}
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSend}
          className="mt-5 space-y-4 border-t border-indigo-100 pt-5"
        >
          {/* Target Exam Presets */}
          <div>
            <p className="mb-2 text-xs font-bold text-slate-700">
              Target Students ({form.examCategories.includes("ALL")
                ? "All Students"
                : `${form.examCategories.length} exams selected`})
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, examCategories: ["ALL"] }))
                }
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  form.examCategories.includes("ALL")
                    ? "bg-slate-900 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                {form.examCategories.includes("ALL") ? <Check size={12} /> : null}
                All Students
              </button>
              <button
                type="button"
                onClick={() => toggleGroup(sscOptions)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  sscOptions.every((o) => form.examCategories.includes(o))
                    ? "bg-blue-600 text-white"
                    : "border border-blue-200 bg-white text-blue-700"
                }`}
              >
                + All SSC Exams
              </button>
              <button
                type="button"
                onClick={() => toggleGroup(railwayOptions)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  railwayOptions.every((o) => form.examCategories.includes(o))
                    ? "bg-emerald-600 text-white"
                    : "border border-emerald-200 bg-white text-emerald-700"
                }`}
              >
                + All Railway Exams
              </button>
              <button
                type="button"
                onClick={() => toggleGroup(biharOptions)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  biharOptions.every((o) => form.examCategories.includes(o))
                    ? "bg-orange-500 text-white"
                    : "border border-orange-200 bg-white text-orange-700"
                }`}
              >
                + All Bihar Exams
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Alert Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., SSC CGL 2026 Full Mock #2 is LIVE!"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent (Red Badge)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Message *
            </label>
            <textarea
              rows={2}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Write a crisp alert message for students..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Category
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="ANNOUNCEMENT">Announcement</option>
                <option value="EXAM">Exam / Mock Alert</option>
                <option value="STUDY_MATERIAL">Study Notes Alert</option>
                <option value="CURRENT_AFFAIR">Current Affairs Alert</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Direct Open Button Link
              </label>
              <select
                value={form.actionUrl}
                onChange={(e) =>
                  setForm({ ...form, actionUrl: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {QUICK_LINKS.map((l) => (
                  <option key={l.label} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Send size={15} />
              {sending ? "Sending..." : "Send Instant Notification"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default TargetedBroadcastCard;
