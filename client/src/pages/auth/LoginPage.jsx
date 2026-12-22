import { useState } from "react";
import {
  BookOpen,
  ChartColumn,
  ClipboardCheck,
  Eye,
  EyeOff,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import BrandLogo from "../../components/common/BrandLogo";
import GoogleSignInButton from "../../components/auth/GoogleSignInButton";
import AuthLayout from "../../layouts/AuthLayout";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { loginThunk } from "../../redux/auth/authThunk";

function LoginPage() {
  const [authTab, setAuthTab] = useState("google"); // "google" | "credentials"
  const [formData, setFormData] = useState({
    emailOrPhone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await dispatch(loginThunk(formData, navigate));
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Invalid email/phone or password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="grid w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">
        {/* Left Section */}
        <div className="hidden flex-col justify-center bg-blue-600 p-12 text-white lg:flex">
          <div className="mb-5">
            <BrandLogo size="lg" theme="dark" />
          </div>

          <p className="mb-10 text-blue-100">
            Smart online examination platform for students and administrators.
          </p>

          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <BookOpen size={28} />
              <span>Online Test Management &amp; Bilingual Notes</span>
            </div>

            <div className="flex items-center gap-4">
              <ClipboardCheck size={28} />
              <span>Instant Result &amp; Rank Generation</span>
            </div>

            <div className="flex items-center gap-4">
              <ChartColumn size={28} />
              <span>Performance Analytics</span>
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-6 lg:hidden">
              <BrandLogo
                size="md"
                subtitle="Online Exam & Learning Platform"
              />
            </div>

            <h2 className="mb-1 text-2xl font-bold text-slate-800 sm:text-3xl">
              Login to continue ðŸ‘‹
            </h2>

            <p className="mb-6 text-sm text-slate-500">
              Sign in with Google (no OTP needed) or use your Mobile / Email.
            </p>

            {/* Dual-Option Segmented Tabs */}
            <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                onClick={() => setAuthTab("google")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                  authTab === "google"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 via-red-500 to-amber-400 text-[10px] font-black text-white">
                  G
                </span>
                Google
              </button>

              <button
                type="button"
                onClick={() => setAuthTab("credentials")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                  authTab === "credentials"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Smartphone size={15} className="text-orange-500" />
                Mobile / Email
              </button>
            </div>

            {authTab === "google" ? (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                    <ShieldCheck size={24} />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">
                    1-Click Student Login
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    No OTP or password required. Sign in or create your free
                    AbhyasVeda account instantly with Gmail.
                  </p>
                </div>

                <GoogleSignInButton text="continue_with" />

                <p className="text-center text-[11px] text-slate-400">
                  Admin or password user? Switch to{" "}
                  <button
                    type="button"
                    onClick={() => setAuthTab("credentials")}
                    className="font-semibold text-blue-600 hover:underline"
                  >
                    Mobile / Email
                  </button>
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <Input
                  label="Email or Phone"
                  name="emailOrPhone"
                  placeholder="Enter email or 10-digit mobile"
                  value={formData.emailOrPhone}
                  onChange={handleChange}
                />

                <div className="mb-5">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-blue-600"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div className="mb-6 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input type="checkbox" />
                    Remember Me
                  </label>

                  <button
                    type="button"
                    onClick={() => navigate("/forgot-password")}
                    className="text-sm font-medium text-blue-600 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <Button type="submit" loading={loading}>
                  Login
                </Button>
              </form>
            )}

            <div className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="font-semibold text-blue-600 hover:underline"
              >
                Create an account
              </button>
            </div>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}

export default LoginPage;

