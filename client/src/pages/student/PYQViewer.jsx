import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, FileText } from "lucide-react";

import pyqService from "../../services/pyqService";

function PYQViewer() {
  const { id } = useParams();

  const [pyq, setPyq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    pyqService
      .getPYQ(id)
      .then((response) => {
        setPyq(response.data);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message || "Unable to open PYQ."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return <p>Loading PYQ...</p>;
  }

  if (error) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-red-700">
        {error}
      </div>
    );
  }

  if (!pyq) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* PYQ Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            {pyq.examName} • {pyq.year}
          </p>

          <h1 className="text-3xl font-bold">
            {pyq.paperName}
          </h1>

          <p className="text-slate-500">
            {pyq.subject}
          </p>
        </div>

        {/* PDF Actions */}
        <div className="flex gap-3">
          {pyq.pdfViewUrl && (
            <a
              target="_blank"
              rel="noreferrer"
              href={pyq.pdfViewUrl}
              className="rounded-lg border px-4 py-2"
            >
              View PDF
            </a>
          )}

          {pyq.pdfDownloadUrl && (
            <a
              href={pyq.pdfDownloadUrl}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white"
            >
              <Download size={17} />
              Download PDF
            </a>
          )}
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-5">
        {(pyq.questions || []).map((question, index) => (
          <div
            key={question._id || index}
            className="rounded-2xl border bg-white p-6 shadow-sm"
          >
            {/* English Question */}
            <p className="font-semibold">
              Q{index + 1}. {question.question}
            </p>

            {/* English Options */}
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div>
                A. {question.optionA}
              </div>

              <div>
                B. {question.optionB}
              </div>

              <div>
                C. {question.optionC}
              </div>

              <div>
                D. {question.optionD}
              </div>
            </div>

            {/* Hindi Question */}
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="font-semibold">
                Hindi
              </p>

              <p className="mt-1">
                {question.questionHindi}
              </p>

              {/* Hindi Options */}
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                <div>
                  A. {question.optionAHindi}
                </div>

                <div>
                  B. {question.optionBHindi}
                </div>

                <div>
                  C. {question.optionCHindi}
                </div>

                <div>
                  D. {question.optionDHindi}
                </div>
              </div>
            </div>

            {/* Correct Answer */}
            <p className="mt-4 text-sm font-semibold text-green-700">
              Answer: {question.correctAnswer}
            </p>

            {/* English Explanation */}
            {question.explanation && (
              <p className="mt-2 text-sm text-slate-600">
                Explanation: {question.explanation}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Full Paper PDF */}
      {pyq.pdfViewUrl && (
        <div className="overflow-hidden rounded-2xl border bg-white">
          <div className="flex items-center gap-2 border-b p-4 font-semibold">
            <FileText size={18} />
            Full Paper
          </div>

          <iframe
            title="PYQ PDF"
            src={pyq.pdfViewUrl}
            className="h-[65vh] min-h-[420px] w-full sm:h-[80vh]"
          />
        </div>
      )}
    </div>
  );
}

export default PYQViewer;