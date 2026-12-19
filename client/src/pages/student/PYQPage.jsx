import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, FileText, Search } from "lucide-react";

import pyqService from "../../services/pyqService";

function PYQPage() {
  const [data, setData] = useState({
    preferredExam: "",
    preferenceRequired: false,
    pyqs: [],
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
        const response = await pyqService.getPYQs(
        search ? { search } : {}
        );

        setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load PYQs."
      );
    } finally {
      setLoading(false);
    }
  };

useEffect(() => {
  const loadPYQs = async () => {
    try {
        const response = await pyqService.getPYQs();

        setData(response.data);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to load PYQs."
      );
    } finally {
      setLoading(false);
    }
  };

  loadPYQs();
}, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          Previous Year Questions
        </h1>

        <p className="mt-1 text-slate-500">
          {data.preferredExam
            ? `Showing PYQs for ${data.preferredExam}`
            : "Set your preferred exam in Profile to view PYQs."}
        </p>
      </div>

      {/* Preferred Exam Warning */}
      {data.preferenceRequired && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-800">
          Please set your preferred exam from{" "}
          <Link
            className="font-semibold underline"
            to="/student/profile"
          >
            Profile
          </Link>{" "}
          first.
        </div>
      )}

      {/* Search */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          load();
        }}
        className="flex gap-3"
      >
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-3.5 text-slate-400"
            size={18}
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search paper or subject"
            className="w-full rounded-xl border px-10 py-3"
          />
        </div>

        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
        >
          Search
        </button>
      </form>

      {/* Content */}
      {loading ? (
        <p>Loading PYQs...</p>
      ) : error ? (
        <div className="rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : data.pyqs.length === 0 ? (
        <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
          No PYQs available for your preferred exam.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {data.pyqs.map((pyq) => (
            <div
              key={pyq._id}
              className="rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900"
            >
              {/* PYQ Information */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-blue-600">
                    {pyq.examName} • {pyq.year}
                  </p>

                  <h2 className="mt-1 text-xl font-bold">
                    {pyq.paperName}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {pyq.subject} •{" "}
                    {pyq.questions?.length || 0} Questions
                  </p>
                </div>

                <FileText className="text-blue-600" />
              </div>

              {/* Actions */}
              <div className="mt-5 flex gap-3">
                <Link
                  to={`/student/pyq/${pyq._id}`}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
                >
                  Read PYQ
                </Link>

                {pyq.pdfOriginalName && (
                  <span className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm">
                    <Download size={16} />
                    PDF Available
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PYQPage;