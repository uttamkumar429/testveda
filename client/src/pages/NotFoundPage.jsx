import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, Compass, Home } from "lucide-react";

function NotFoundPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  const handleGoHome = () => {
    if (isAuthenticated && user?.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
      return;
    }

    if (isAuthenticated && user?.role === "student") {
      navigate("/student/dashboard", { replace: true });
      return;
    }

    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-lg sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <Compass size={32} />
        </div>

        <p className="mt-5 text-sm font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
          404 Error
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          Page Not Found
        </h1>

        <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
          The page you are looking for does not exist or may have been moved.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft size={16} />
            Go Back
          </button>

          <button
            type="button"
            onClick={handleGoHome}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Home size={16} />
            {isAuthenticated ? "Back to Dashboard" : "Go to Login"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
