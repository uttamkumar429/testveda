import { useEffect, useState } from "react";
import { ArrowLeft, Download, FileText, Languages, Loader2 } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import studyMaterialService from "../../services/studyMaterialService";

function StudyMaterialViewer() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialLang = searchParams.get("lang") === "hi" ? "hi" : "en";
  const [lang, setLang] = useState(initialLang);

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");

  // Load material metadata & signed URLs
  useEffect(() => {
    let active = true;

    const loadMaterial = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await studyMaterialService.getMaterialById(id, lang);
        if (!active) return;

        const materialData = response?.data?.data || null;
        if (!materialData) {
          throw new Error("Study material not found.");
        }

        setMaterial(materialData);
        if (materialData.activeLanguage) {
          setLang(materialData.activeLanguage);
        }
      } catch (requestError) {
        if (!active) return;
        const message =
          requestError?.response?.data?.message ||
          requestError?.message ||
          "Unable to open study material.";
        setError(message);
        if (requestError?.response?.status === 403) {
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (id) loadMaterial();
    return () => {
      active = false;
    };
  }, [id]);

  // Fetch PDF blob whenever selected language changes
  useEffect(() => {
    if (!material) return;
    let active = true;
    let objectUrl = "";

    const targetSignedUrl =
      material.viewerUrls?.[lang] || material.viewerUrl || "";

    if (!targetSignedUrl) {
      setPdfUrl("");
      return;
    }

    const fetchBlob = async () => {
      try {
        setPdfLoading(true);
        const pdfResponse = await fetch(targetSignedUrl);
        if (!pdfResponse.ok) {
          throw new Error("Unable to load the study material PDF.");
        }
        const pdfBlob = new Blob([await pdfResponse.arrayBuffer()], {
          type: "application/pdf",
        });
        objectUrl = URL.createObjectURL(pdfBlob);
        if (!active) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setPdfUrl(objectUrl);
      } catch (err) {
        if (!active) return;
        toast.error(err?.message || "Unable to load PDF.");
      } finally {
        if (active) setPdfLoading(false);
      }
    };

    fetchBlob();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [material, lang]);

  const handleLanguageChange = (nextLang) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    setSearchParams({ lang: nextLang }, { replace: true });
  };

  const handleBack = () => {
    navigate("/student/study-materials");
  };

  const handleDownload = () => {
    if (!pdfUrl) return;
    window.open(pdfUrl, "_blank", "noopener,noreferrer");
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="text-center">
          <Loader2 size={42} className="mx-auto animate-spin text-blue-600" />
          <p className="mt-4 font-medium text-slate-600 dark:text-slate-300">
            Opening study material...
          </p>
        </div>
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="max-w-lg rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <FileText size={42} className="mx-auto text-red-500" />
          <h1 className="mt-4 text-xl font-bold text-red-700 dark:text-red-400">
            Unable to open material
          </h1>
          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {error || "Study material not found."}
          </p>
          <button
            type="button"
            onClick={handleBack}
            className="mt-6 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Back to Study Material
          </button>
        </div>
      </div>
    );
  }

  const hasBothLanguages = Boolean(material.hasEnglish && material.hasHindi);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="rounded-xl border border-slate-200 p-2.5 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-slate-900 dark:text-white">
              {material.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {material.subject}
              {material.chapter ? ` • ${material.chapter}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Bilingual Switcher */}
          {hasBothLanguages && (
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
              <span className="px-2 text-slate-500">
                <Languages size={15} />
              </span>
              <button
                type="button"
                onClick={() => handleLanguageChange("en")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  lang === "en"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLanguageChange("hi")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                  lang === "hi"
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                }`}
              >
                हिंदी
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownload}
            disabled={!pdfUrl || pdfLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            <Download size={16} />
            {lang === "hi" ? "Open Hindi PDF" : "Open English PDF"}
          </button>
        </div>
      </div>

      {/* VIEWER */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm dark:border-slate-800 dark:bg-slate-800">
        {pdfLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-xs">
            <div className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow">
              <Loader2 size={18} className="animate-spin text-blue-600" />
              <span>
                Switching to {lang === "hi" ? "Hindi (हिंदी)" : "English"} notes...
              </span>
            </div>
          </div>
        )}
        {pdfUrl ? (
          <iframe
            key={pdfUrl}
            title={`${material.title} (${lang.toUpperCase()})`}
            src={pdfUrl}
            className="h-[65vh] min-h-[420px] w-full bg-white sm:h-[calc(100vh-220px)] sm:min-h-[600px]"
          />
        ) : (
          <div className="flex h-[50vh] items-center justify-center text-sm text-slate-500">
            Loading PDF...
          </div>
        )}
      </div>
    </div>
  );
}

export default StudyMaterialViewer;
