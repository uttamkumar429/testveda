import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Smartphone,
} from "lucide-react";

import AuthLayout from "../../layouts/AuthLayout";
import Button from "../../components/ui/Button";
import authService from "../../services/authService";
import {
  loadMsg91Widget,
  initializeMsg91Widget,
} from "../../services/msg91Widget";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

const validateStrongPassword = (password) => {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must contain at least one special character.";
  }
  return "";
};

function ForgotPasswordPage() {
  const navigate = useNavigate();

  // step: 1 = enter phone, 2 = verify OTP & set new password
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [sdkReady, setSdkReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const reqIdRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    const setupMsg91 = async () => {
      try {
        await loadMsg91Widget();
        if (!mountedRef.current) return;

        const widgetId = import.meta.env.VITE_MSG91_WIDGET_ID;
        const tokenAuth = import.meta.env.VITE_MSG91_TOKEN_AUTH;

        if (!widgetId || !tokenAuth) {
          throw new Error("MSG91 OTP configuration is missing.");
        }

        initializeMsg91Widget({
          widgetId,
          tokenAuth,
          success: () => {},
          failure: (widgetError) => {
            console.error(
              "MSG91 Widget Error:",
              widgetError?.message || "OTP service error"
            );
          },
        });

        await new Promise((resolve, reject) => {
          const startedAt = Date.now();
          const check = () => {
            if (!mountedRef.current) return;
            if (
              typeof window.sendOtp === "function" &&
              typeof window.verifyOtp === "function"
            ) {
              resolve();
              return;
            }
            if (Date.now() - startedAt >= 10000) {
              reject(new Error("OTP service took too long to initialize."));
              return;
            }
            window.setTimeout(check, 100);
          };
          check();
        });

        if (mountedRef.current) {
          setSdkReady(true);
        }
      } catch (err) {
        console.error("MSG91 Init Error:", err?.message || err);
        if (mountedRef.current) {
          setError("Unable to load OTP service. Please refresh and try again.");
        }
      }
    };

    setupMsg91();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  const sendOtpToPhone = useCallback((targetPhone) => {
    return new Promise((resolve, reject) => {
      if (!window.sendOtp) {
        reject(new Error("OTP service is still loading. Please wait a moment."));
        return;
      }

      window.sendOtp(
        `91${targetPhone}`,
        (data) => {
          const requestId =
            data?.reqId || data?.requestId || data?.message || null;
          if (!requestId) {
            reject(new Error("Unable to send OTP. Please try again."));
            return;
          }
          reqIdRef.current = requestId;
          resolve(data);
        },
        (err) => {
          reject(
            new Error(
              err?.message === "IPBlocked"
                ? "OTP service is temporarily unavailable. Please try again later."
                : err?.message || "Unable to send OTP. Please try again."
            )
          );
        }
      );
    });
  }, []);

  const verifyOtpWithWidget = useCallback((otpValue) => {
    return new Promise((resolve, reject) => {
      if (!window.verifyOtp) {
        reject(new Error("OTP service is not ready."));
        return;
      }

      window.verifyOtp(
        otpValue,
        (data) => {
          const accessToken =
            data?.message || data?.accessToken || data?.token || null;
          if (!accessToken || typeof accessToken !== "string") {
            reject(new Error("Invalid OTP verification response."));
            return;
          }
          resolve(accessToken);
        },
        (err) => {
          reject(new Error(err?.message || "Invalid or expired OTP."));
        },
        reqIdRef.current
      );
    });
  }, []);

  const handleSendOtp = async (event) => {
    event.preventDefault();
    setError("");
    setInfo("");

    const normalizedPhone = phone.trim();

    if (!/^[0-9]{10}$/.test(normalizedPhone)) {
      setError("Please enter a valid 10-digit registered mobile number.");
      return;
    }

    if (!sdkReady) {
      setError("OTP service is loading. Please try again in a moment.");
      return;
    }

    setLoading(true);
    try {
      await authService.checkResetPhone(normalizedPhone);
      await sendOtpToPhone(normalizedPhone);

      setStep(2);
      setOtp("");
      setResendTimer(RESEND_COOLDOWN);
      setInfo(`A 6-digit OTP has been sent to +91 ${normalizedPhone}.`);
      toast.success("OTP sent to your registered mobile number.");
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to send OTP. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || resending) return;
    setError("");
    setResending(true);
    try {
      await sendOtpToPhone(phone.trim());
      setResendTimer(RESEND_COOLDOWN);
      setInfo(`A new OTP has been sent to +91 ${phone.trim()}.`);
      toast.success("OTP resent successfully.");
    } catch (err) {
      setError(err?.message || "Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    setError("");

    if (otp.trim().length !== OTP_LENGTH) {
      setError("Please enter the 6-digit OTP.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    const strengthError = validateStrongPassword(newPassword);
    if (strengthError) {
      setError(strengthError);
      return;
    }

    setLoading(true);
    try {
      const accessToken = await verifyOtpWithWidget(otp.trim());

      await authService.resetPasswordWithOtp({
        phone: phone.trim(),
        accessToken,
        newPassword,
      });

      toast.success("Password reset successfully! Please login.");
      navigate("/login", { replace: true });
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to reset password. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-10">
        {/* Brand */}
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <BookOpen size={20} />
          </div>
          <div>
            <p className="text-lg font-bold leading-tight text-slate-900">
              AbhyasVeda
            </p>
            <p className="text-xs text-slate-500">Account Recovery</p>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Reset Password
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          {step === 1
            ? "Enter your registered 10-digit mobile number to receive a verification OTP."
            : "Verify the OTP sent to your phone and choose a strong new password."}
        </p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {info && !error && (
          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
            {info}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="reset-phone"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Registered Mobile Number
              </label>

              <div className="relative">
                <Smartphone
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="reset-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ""));
                    setError("");
                  }}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 outline-none transition focus:border-blue-600"
                />
              </div>
            </div>

            <Button type="submit" loading={loading}>
              Send OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="reset-otp"
                  className="text-sm font-medium text-slate-700"
                >
                  6-Digit OTP
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setError("");
                    setInfo("");
                  }}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Change number
                </button>
              </div>

              <div className="relative">
                <ShieldCheck
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="reset-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={OTP_LENGTH}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ""));
                    setError("");
                  }}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-4 tracking-widest outline-none transition focus:border-blue-600"
                />
              </div>

              <div className="mt-2 text-right">
                <button
                  type="button"
                  disabled={resendTimer > 0 || resending}
                  onClick={handleResendOtp}
                  className="text-xs font-semibold text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
                >
                  {resendTimer > 0
                    ? `Resend OTP in ${resendTimer}s`
                    : resending
                    ? "Resending..."
                    : "Resend OTP"}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reset-new-password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                New Password
              </label>
              <div className="relative">
                <KeyRound
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="reset-new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Create strong new password"
                  className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-12 outline-none transition focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <KeyRound
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-slate-300 py-3 pl-11 pr-12 outline-none transition focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Minimum 8 characters with uppercase, lowercase, number, and special
              character.
            </p>

            <Button type="submit" loading={loading}>
              Verify &amp; Reset Password
            </Button>
          </form>
        )}

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            Back to Login
          </button>
        </div>
      </div>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;

