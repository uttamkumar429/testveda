import { useEffect, useState } from "react";

import adminPYQService from "../../services/adminPYQService";

const blank = {
  examName: "",
  year: new Date().getFullYear(),
  paperName: "",
  subject: "",
  description: "",
  questions: "[]",
  file: null,
};

function PYQ() {
  const [form, setForm] = useState(blank);
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const load = async () => {
    const response = await adminPYQService.getPYQs();

    setItems(response.data?.data || response.data || []);
  };

  useEffect(() => {
    const loadPYQs = async () => {
      try {
        const response = await adminPYQService.getPYQs();

        setItems(response.data?.data || response.data || []);
      } catch (error) {
        setMessage(
          error.response?.data?.message ||
            "Unable to load PYQs."
        );
      }
    };

    loadPYQs();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleFileChange = (event) => {
    setForm((current) => ({
      ...current,
      file: event.target.files?.[0] || null,
    }));
  };

  const resetForm = () => {
    setForm(blank);
    setEditingId(null);
    setMessage("");
  };

  const startEdit = (item) => {
    setEditingId(item._id);

    setForm({
      examName: item.examName || "",
      year: item.year || new Date().getFullYear(),
      paperName: item.paperName || "",
      subject: item.subject || "",
      description: item.description || "",
      questions: JSON.stringify(
        item.questions || [],
        null,
        2
      ),
      file: null,
    });

    setMessage("");
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const submit = async (event) => {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== null) {
          formData.append(key, value);
        }
      });

      if (editingId) {
        await adminPYQService.updatePYQ(
          editingId,
          formData
        );

        setMessage("PYQ updated successfully.");
      } else {
        await adminPYQService.createPYQ(formData);

        setMessage("PYQ created successfully.");
      }

      resetForm();

      await load();
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Unable to save PYQ."
      );
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this PYQ?")) {
      return;
    }

    try {
      await adminPYQService.deletePYQ(id);

      if (editingId === id) {
        resetForm();
      }

      await load();
      setMessage("PYQ deleted successfully.");
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Unable to delete PYQ."
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            PYQ Management
          </h1>

          <p className="text-slate-500">
            Upload the full paper and store searchable
            questions.
          </p>
        </div>

        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700"
          >
            Add New PYQ
          </button>
        )}
      </div>

      {/* Create / Update PYQ Form */}
      <form
        onSubmit={submit}
        className="grid gap-4 rounded-2xl border bg-white p-6 md:grid-cols-2"
      >
        <input
          required
          name="examName"
          placeholder="Exam name"
          value={form.examName}
          onChange={handleChange}
          className="rounded-lg border p-3"
        />

        <input
          required
          name="year"
          type="number"
          placeholder="Year"
          value={form.year}
          onChange={handleChange}
          className="rounded-lg border p-3"
        />

        <input
          required
          name="paperName"
          placeholder="Paper / Shift name"
          value={form.paperName}
          onChange={handleChange}
          className="rounded-lg border p-3"
        />

        <input
          required
          name="subject"
          placeholder="Subject"
          value={form.subject}
          onChange={handleChange}
          className="rounded-lg border p-3"
        />

        <textarea
          name="description"
          placeholder="Description"
          value={form.description}
          onChange={handleChange}
          className="rounded-lg border p-3 md:col-span-2"
        />

        <textarea
          required
          name="questions"
          rows={10}
          value={form.questions}
          onChange={handleChange}
          className="rounded-lg border p-3 font-mono text-sm md:col-span-2"
          placeholder='Questions JSON array: [{"question":"...","optionA":"...","optionB":"...","optionC":"...","optionD":"...","correctAnswer":"A","questionHindi":"...","optionAHindi":"...","optionBHindi":"...","optionCHindi":"...","optionDHindi":"...","marks":1,"negativeMarks":0.25,"explanation":"","explanationHindi":""}]'
        />

        <div className="md:col-span-2">
          <input
            required={!editingId}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            className="w-full rounded-lg border p-3"
          />

          {editingId && (
            <p className="mt-1 text-sm text-slate-500">
              Leave empty to keep the existing PDF.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white md:col-span-2 disabled:opacity-60"
        >
          {loading
            ? editingId
              ? "Updating..."
              : "Uploading..."
            : editingId
              ? "Update PYQ"
              : "Create PYQ"}
        </button>

        {message && (
          <p className="md:col-span-2 text-sm">
            {message}
          </p>
        )}
      </form>

      {/* Existing PYQs */}
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item._id}
            className="flex items-center justify-between rounded-xl border bg-white p-4"
          >
            <div>
              <p className="font-semibold">
                {item.examName} • {item.year} •{" "}
                {item.paperName}
              </p>

              <p className="text-sm text-slate-500">
                {item.subject} •{" "}
                {item.questions?.length || 0} questions
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => startEdit(item)}
                className="rounded-lg bg-blue-50 px-4 py-2 text-blue-600"
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => remove(item._id)}
                className="rounded-lg bg-red-50 px-4 py-2 text-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PYQ;