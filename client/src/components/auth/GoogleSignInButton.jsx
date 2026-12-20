import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { googleLoginThunk } from "../../redux/auth/authThunk";

function GoogleSignInButton({ text = "continue_with" }) {
  const buttonRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);

  const clientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;
    let attempts = 0;

    const tryInit = () => {
      if (cancelled) return;
      if (window.google?.accounts?.id && buttonRef.current) {
        setScriptReady(true);
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              toast.error("Google sign-in was cancelled.");
              return;
            }
            try {
              setLoading(true);
              await dispatch(googleLoginThunk(response.credential, navigate));
            } catch (err) {
              toast.error(
                err?.response?.data?.message ||
                  "Google login failed. Please try again."
              );
            } finally {
              setLoading(false);
            }
          },
        });

        buttonRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: "outline",
          size: "large",
          shape: "pill",
          text,
          width: Math.min(360, buttonRef.current.offsetWidth || 320),
        });
        return;
      }

      if (attempts < 30) {
        attempts += 1;
        setTimeout(tryInit, 250);
      }
    };

    tryInit();
    return () => {
      cancelled = true;
    };
  }, [clientId, dispatch, navigate, text]);

  if (!clientId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs text-amber-800">
        Google Sign-In is almost ready — add{" "}
        <code className="font-bold">VITE_GOOGLE_CLIENT_ID</code> in Render
        Environment Variables and redeploy.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div
        ref={buttonRef}
        className={`flex min-h-[44px] w-full items-center justify-center ${
          loading ? "pointer-events-none opacity-60" : ""
        }`}
      />
      {!scriptReady ? (
        <p className="mt-2 text-center text-xs text-slate-400">
          Loading Google Sign-In...
        </p>
      ) : null}
      {loading ? (
        <p className="mt-2 text-center text-xs font-medium text-blue-600">
          Signing you in with Google...
        </p>
      ) : null}
    </div>
  );
}

export default GoogleSignInButton;
