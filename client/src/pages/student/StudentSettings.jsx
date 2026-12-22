import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Bell,
  Lock,
  User,
  LogOut,
  Eye,
  EyeOff,
  Save,
  Sun,
  Moon,
  Monitor,
  Languages,
  SlidersHorizontal,
  Check,
  ChevronRight,
  Target,
  Crown,
  HelpCircle,
  Type,
  Timer,
  BookOpenCheck,
  ShieldCheck,
  Flame,
} from "lucide-react";

import authService from "../../services/authService";
import { EXAM_PREFERENCE_GROUPS } from "../../constants/examPreferences";
import {
  fetchProfile,
  updateProfile,
} from "../../redux/studentProfile/profileThunk";
import {
  fetchNotificationPreferences,
  updateNotificationPreferences,
} from "../../redux/studentNotificationPreference/notificationPreferenceThunk";
import {
  selectNotificationPreferences,
  selectNotificationPreferencesLoading,
  selectNotificationPreferencesUpdating,
  selectNotificationPreferencesError,
} from "../../redux/studentNotificationPreference/notificationPreferenceSelectors";

const TABS = [
  { id: "account", label: "Account & Exam", icon: User },
  { id: "preferences", label: "Exam & Display", icon: SlidersHorizontal },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Lock },
];

const DAILY_GOALS = [
  { value: 15, label: "15 Qs / day", tag: "Light" },
  { value: 30, label: "30 Qs / day", tag: "Recommended" },
  { value: 50, label: "50 Qs / day", tag: "Board Topper" },
  { value: 75, label: "75 Qs / day", tag: "Intense" },
];

const FONT_SIZES = [
  { id: "normal", label: "Normal", previewClass: "text-sm" },
  { id: "large", label: "Large", previewClass: "text-base" },
  { id: "xlarge", label: "Extra Large", previewClass: "text-lg" },
];

const PRESERVED_PREF_KEYS = [
  "studentTheme",
  "studentLanguage",
  "studentFontSize",
  "studentDailyGoal",
  "studentTimerAlert",
];

function StudentSettings() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [activeTab, setActiveTab] = useState("account");

  // ======================================
  // REDUX STATE
  // ======================================
  const profile = useSelector((state) => state.studentProfile?.profile);
  const notificationPreferences = useSelector(selectNotificationPreferences);
  const notificationLoading = useSelector(selectNotificationPreferencesLoading);
  const notificationUpdating = useSelector(selectNotificationPreferencesUpdating);
  const notificationError = useSelector(selectNotificationPreferencesError);

  // ======================================
  // TARGET EXAM & DAILY GOAL
  // ======================================
  const [selectedExam, setSelectedExam] = useState("");
  const [savingExam, setSavingExam] = useState(false);

  const [dailyGoal, setDailyGoal] = useState(() => {
    const saved = Number(localStorage.getItem("studentDailyGoal"));
    return [15, 30, 50, 75].includes(saved) ? saved : 30;
  });

  useEffect(() => {
    if (!profile) {
      dispatch(fetchProfile());
    }
  }, [dispatch, profile]);

  useEffect(() => {
    if (profile?.preferredExam !== undefined) {
      setSelectedExam(profile.preferredExam || "");
    }
  }, [profile?.preferredExam]);

  const handleSaveTargetExam = async () => {
    if (!selectedExam) {
      toast.error("Please select a target exam first.");
      return;
    }
    if (savingExam) return;

    try {
      setSavingExam(true);
      await dispatch(updateProfile({ preferredExam: selectedExam })).unwrap();
      toast.success(`Target exam updated to ${selectedExam}`);
    } catch (err) {
      toast.error(err || "Failed to update target exam.");
    } finally {
      setSavingExam(false);
    }
  };

  const handleDailyGoalChange = (val) => {
    setDailyGoal(val);
    localStorage.setItem("studentDailyGoal", String(val));
    toast.success(`Daily practice goal set to ${val} questions/day.`);
  };

  // ======================================
  // DISPLAY & EXAM ROOM PREFERENCES
  // ======================================
  const [theme, setTheme] = useState(
    () => localStorage.getItem("studentTheme") || "system"
  );

  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem("studentLanguage");
    return saved === "hi" ? "hi" : "en";
  });

  const [fontSize, setFontSize] = useState(() => {
    const saved = localStorage.getItem("studentFontSize");
    return ["normal", "large", "xlarge"].includes(saved) ? saved : "normal";
  });

  const [timerAlert, setTimerAlert] = useState(
    () => localStorage.getItem("studentTimerAlert") !== "false"
  );

  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = () => {
      const systemPrefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      const resolvedTheme =
        theme === "system" ? (systemPrefersDark ? "dark" : "light") : theme;

      root.classList.remove("light", "dark");
      root.classList.add(resolvedTheme);
      root.style.colorScheme = resolvedTheme;
    };

    applyTheme();
    if (theme !== "system") return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("studentLanguage", language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    localStorage.setItem("studentFontSize", fontSize);
    document.documentElement.dataset.questionFontSize = fontSize;
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem("studentTimerAlert", String(timerAlert));
  }, [timerAlert]);

  const handleThemeChange = (value) => {
    setTheme(value);
    localStorage.setItem("studentTheme", value);
    toast.success(
      `Appearance set to ${
        value === "light" ? "Light" : value === "dark" ? "Dark" : "System Default"
      }.`
    );
  };

  const handleLanguageChange = (value) => {
    setLanguage(value);
    toast.success(
      value === "hi"
        ? "Default question medium set to à¤¹à¤¿à¤¨à¥à¤¦à¥€."
        : "Default question medium set to English."
    );
  };

  const handleFontSizeChange = (value) => {
    setFontSize(value);
    toast.success("Question font size updated.");
  };

  // ======================================
  // NOTIFICATIONS
  // ======================================
  useEffect(() => {
    dispatch(fetchNotificationPreferences());
  }, [dispatch]);

  const handleNotificationToggle = async (field) => {
    if (notificationUpdating) return;
    const currentValue = notificationPreferences?.[field];

    try {
      await dispatch(
        updateNotificationPreferences({ [field]: !currentValue })
      ).unwrap();
      toast.success("Notification preference updated.");
    } catch (error) {
      toast.error(error || "Failed to update notification preference.");
    }
  };

  // ======================================
  // SECURITY / PASSWORD
  // ======================================
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    setPasswordError("");
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const pwChecks = {
    length: passwordData.newPassword.length >= 8,
    upper: /[A-Z]/.test(passwordData.newPassword),
    lower: /[a-z]/.test(passwordData.newPassword),
    number: /[0-9]/.test(passwordData.newPassword),
    special: /[^A-Za-z0-9]/.test(passwordData.newPassword),
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (changingPassword) return;

    const { currentPassword, newPassword, confirmPassword } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }
    if (
      !pwChecks.length ||
      !pwChecks.upper ||
      !pwChecks.lower ||
      !pwChecks.number ||
      !pwChecks.special
    ) {
      setPasswordError(
        "Password must be 8+ characters with uppercase, lowercase, number, and special character."
      );
      return;
    }

    try {
      setChangingPassword(true);
      setPasswordError("");
      await authService.changePassword({ currentPassword, newPassword });
      toast.success("Password changed successfully.");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to change password.";
      setPasswordError(message);
      toast.error(message);
    } finally {
      setChangingPassword(false);
    }
  };

  // ======================================
  // LOGOUT (Preserves saved display preferences)
  // ======================================
  const handleLogout = () => {
    const savedPrefs = {};
    PRESERVED_PREF_KEYS.forEach((k) => {
      const v = localStorage.getItem(k);
      if (v !== null) savedPrefs[k] = v;
    });

    localStorage.clear();

    Object.entries(savedPrefs).forEach(([k, v]) => {
      localStorage.setItem(k, v);
    });

    toast.success("Signed out successfully.");
    navigate("/", { replace: true });
  };

  const ThemeIcon =
    theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  const activeFontMeta =
    FONT_SIZES.find((f) => f.id === fontSize) || FONT_SIZES[0];

  const isExamDirty =
    Boolean(selectedExam) && selectedExam !== (profile?.preferredExam || "");

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage your target exam, study preferences, notifications, and account security.
          </p>
        </div>

        {/* Compact Appearance Dropdown in Header */}
        <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:self-auto">
          <ThemeIcon size={16} className="shrink-0 text-blue-600 dark:text-blue-400" />
          <label
            htmlFor="quick-appearance-select"
            className="text-xs font-semibold text-slate-500 dark:text-slate-400"
          >
            Theme:
          </label>
          <select
            id="quick-appearance-select"
            value={theme}
            onChange={(e) => handleThemeChange(e.target.value)}
            className="cursor-pointer bg-transparent pr-1 text-xs font-semibold text-slate-800 outline-none dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ======================================
          TAB 1: ACCOUNT & EXAM
      ====================================== */}
      {activeTab === "account" && (
        <div className="space-y-6">
          {/* Target Exam Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SectionHeader
              icon={<Target size={20} />}
              iconClassName="bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              title="Target Exam Preference"
              description="Mock Tests, Available Exams, Chapter Tests & Study Materials automatically match this exam."
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <select
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
                className="w-full flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">-- Select Your Target Exam --</option>
                {EXAM_PREFERENCE_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.options.map((exam) => (
                      <option key={exam} value={exam}>
                        {exam}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>

              <button
                type="button"
                onClick={handleSaveTargetExam}
                disabled={savingExam || !isExamDirty}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={16} />
                {savingExam ? "Saving..." : "Save Exam"}
              </button>
            </div>

            {profile?.preferredExam && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Active Target Exam:{" "}
                <strong className="text-blue-600 dark:text-blue-400">
                  {profile.preferredExam}
                </strong>
              </p>
            )}
          </section>

          {/* Daily Practice Goal */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SectionHeader
              icon={<Flame size={20} />}
              iconClassName="bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
              title="Daily Practice Goal"
              description="Set a realistic daily question target to stay consistent."
            />

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {DAILY_GOALS.map((g) => {
                const active = dailyGoal === g.value;
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => handleDailyGoalChange(g.value)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "border-blue-600 bg-blue-50 ring-2 ring-blue-100 dark:bg-blue-500/15 dark:ring-blue-500/20"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {g.label}
                      </span>
                      {active && <Check size={15} className="text-blue-600" />}
                    </div>
                    <span className="mt-1 inline-block text-xs text-slate-500 dark:text-slate-400">
                      {g.tag}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Account Hub Quick Links */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SectionHeader
              icon={<User size={20} />}
              iconClassName="bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
              title="Account Hub"
              description="Quick access to your profile, subscription, and support."
            />

            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              <QuickLinkRow
                icon={<User size={18} className="text-blue-600" />}
                title="My Profile"
                description="View or edit your name, photo, phone, and academic info."
                onClick={() => navigate("/student/profile")}
              />
              <QuickLinkRow
                icon={<Crown size={18} className="text-amber-500" />}
                title="Subscription & Plans"
                description="Manage active test series plans and unlocked exams."
                onClick={() => navigate("/student/subscription")}
              />
              <QuickLinkRow
                icon={<HelpCircle size={18} className="text-emerald-600" />}
                title="Help & Support"
                description="Report an issue, check FAQs, or contact your coaching team."
                onClick={() => navigate("/student/help")}
              />
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-between rounded-xl border border-red-200 bg-red-50/50 px-4 py-3.5 text-left text-red-600 transition hover:bg-red-50 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <div className="flex items-center gap-3">
                  <LogOut size={18} />
                  <div>
                    <p className="text-sm font-semibold">Sign Out</p>
                    <p className="text-xs text-red-500/90 dark:text-red-400/80">
                      Log out safely without losing your display preferences.
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ======================================
          TAB 2: EXAM & DISPLAY PREFERENCES
      ====================================== */}
      {activeTab === "preferences" && (
        <div className="space-y-6">
          {/* Compact Appearance Dropdown Row + Question Medium */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SectionHeader
              icon={<SlidersHorizontal size={20} />}
              iconClassName="bg-purple-100 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400"
              title="Display & Language"
              description="Keep your study screen comfortable for long practice sessions."
            />

            <div className="space-y-4">
              {/* Appearance Compact Dropdown */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <ThemeIcon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Appearance Theme
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Choose Light, Dark, or follow your device setting.
                    </p>
                  </div>
                </div>

                <select
                  aria-label="Appearance Theme"
                  value={theme}
                  onChange={(e) => handleThemeChange(e.target.value)}
                  className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:w-48"
                >
                  <option value="light">â˜€ï¸ Light Mode</option>
                  <option value="dark">ðŸŒ™ Dark Mode</option>
                  <option value="system">ðŸ’» System Default</option>
                </select>
              </div>

              {/* Default Question Medium */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <Languages size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Default Question Medium
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Preferred language for bilingual tests, solutions &amp; revision.
                    </p>
                  </div>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange("en")}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      language === "en"
                        ? "bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange("hi")}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                      language === "hi"
                        ? "bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    à¤¹à¤¿à¤¨à¥à¤¦à¥€
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Exam Room Preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <SectionHeader
              icon={<Type size={20} />}
              iconClassName="bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
              title="Exam Room Experience"
              description="Adjust question readability and exam timer reminders."
            />

            <div className="space-y-4">
              {/* Font Size Selector + Live Preview */}
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Question Font Size
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Helpful for reading math formulas and Hindi text on mobile.
                    </p>
                  </div>

                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
                    {FONT_SIZES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => handleFontSizeChange(f.id)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                          fontSize === f.id
                            ? "bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400"
                            : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-slate-50 p-3 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Live Preview
                  </p>
                  <p className={`mt-1 font-medium ${activeFontMeta.previewClass}`}>
                    {language === "hi"
                      ? "Q1. à¤ªà¥à¤°à¤•à¤¾à¤¶ à¤•à¥‡ à¤ªà¤°à¤¾à¤µà¤°à¥à¤¤à¤¨ à¤•à¥‡ à¤•à¤¿à¤¤à¤¨à¥‡ à¤¨à¤¿à¤¯à¤® à¤¹à¥‹à¤¤à¥‡ à¤¹à¥ˆà¤‚? (A) 1  (B) 2  (C) 3  (D) 4"
                      : "Q1. How many laws of reflection of light are there? (A) 1  (B) 2  (C) 3  (D) 4"}
                  </p>
                </div>
              </div>

              {/* Last 5-Minute Timer Alert */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex items-center gap-3 pr-4">
                  <Timer size={18} className="shrink-0 text-amber-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Last 5-Minute Timer Alert
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Highlight the countdown timer when 5 minutes remain in an exam.
                    </p>
                  </div>
                </div>
                <Toggle
                  checked={timerAlert}
                  onChange={() => {
                    setTimerAlert((prev) => !prev);
                    toast.success("Timer alert preference updated.");
                  }}
                  label="Last 5-Minute Timer Alert"
                />
              </div>

              {/* Revision Hub Auto-Sync Info */}
              <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="flex items-center gap-3 pr-4">
                  <BookOpenCheck size={18} className="shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Auto-Sync Mistakes to Revision Hub
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Every wrong answer from your mock tests is automatically added to your Revision Hub.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Active
                </span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ======================================
          TAB 3: NOTIFICATIONS
      ====================================== */}
      {activeTab === "notifications" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <SectionHeader
            icon={<Bell size={20} />}
            iconClassName="bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400"
            title="Notification Preferences"
            description="Choose which alerts you want to receive on AbhyasVeda."
          />

          {notificationError && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              {notificationError}
            </div>
          )}

          {notificationLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="animate-pulse rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-2">
                      <div className="h-4 w-44 rounded bg-slate-200 dark:bg-slate-700" />
                      <div className="h-3 w-64 max-w-full rounded bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <div className="h-6 w-11 rounded-full bg-slate-200 dark:bg-slate-700" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <NotificationToggle
                title="Exam Notifications"
                description="Get alerted when new Weekly Tests, Pre-Boards, or Mock Tests go live."
                checked={Boolean(notificationPreferences?.examNotifications)}
                disabled={notificationUpdating}
                onChange={() => handleNotificationToggle("examNotifications")}
              />
              <NotificationToggle
                title="Result Notifications"
                description="Get notified when your score, rank, and Loss Radar are ready."
                checked={Boolean(notificationPreferences?.resultNotifications)}
                disabled={notificationUpdating}
                onChange={() => handleNotificationToggle("resultNotifications")}
              />
              <NotificationToggle
                title="Announcement Notifications"
                description="Receive important updates and study notices from your teachers."
                checked={Boolean(
                  notificationPreferences?.announcementNotifications
                )}
                disabled={notificationUpdating}
                onChange={() =>
                  handleNotificationToggle("announcementNotifications")
                }
              />
            </div>
          )}
        </section>
      )}

      {/* ======================================
          TAB 4: SECURITY
      ====================================== */}
      {activeTab === "security" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <SectionHeader
            icon={<ShieldCheck size={20} />}
            iconClassName="bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
            title="Account Security"
            description="Update your password regularly to keep your account safe."
          />

          <form onSubmit={handleChangePassword} className="max-w-xl space-y-4">
            <PasswordInput
              id="currentPassword"
              label="Current Password"
              name="currentPassword"
              value={passwordData.currentPassword}
              onChange={handlePasswordChange}
              visible={showPasswords.current}
              onToggle={() => togglePasswordVisibility("current")}
              disabled={changingPassword}
              autoComplete="current-password"
              placeholder="Enter current password"
            />

            <PasswordInput
              id="newPassword"
              label="New Password"
              name="newPassword"
              value={passwordData.newPassword}
              onChange={handlePasswordChange}
              visible={showPasswords.new}
              onToggle={() => togglePasswordVisibility("new")}
              disabled={changingPassword}
              autoComplete="new-password"
              placeholder="Enter new password"
            />

            {/* Live Password Strength Checklist */}
            <div className="flex flex-wrap gap-2">
              {[
                { ok: pwChecks.length, label: "8+ chars" },
                { ok: pwChecks.upper, label: "Uppercase" },
                { ok: pwChecks.lower, label: "Lowercase" },
                { ok: pwChecks.number, label: "Number" },
                { ok: pwChecks.special, label: "Special char" },
              ].map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    item.ok
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  <Check size={12} />
                  {item.label}
                </span>
              ))}
            </div>

            <PasswordInput
              id="confirmPassword"
              label="Confirm New Password"
              name="confirmPassword"
              value={passwordData.confirmPassword}
              onChange={handlePasswordChange}
              visible={showPasswords.confirm}
              onToggle={() => togglePasswordVisibility("confirm")}
              disabled={changingPassword}
              autoComplete="new-password"
              placeholder="Confirm new password"
            />

            {passwordError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-600 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                {passwordError}
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={changingPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {changingPassword ? "Changing Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

// ======================================
// REUSABLE SUB-COMPONENTS
// ======================================

function SectionHeader({ icon, iconClassName, title, description }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className={`rounded-xl p-2.5 ${iconClassName}`}>{icon}</div>
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
          {description}
        </p>
      </div>
    </div>
  );
}

function QuickLinkRow({ icon, title, description, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between bg-white px-4 py-3.5 text-left transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/70"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>
      <ChevronRight size={18} className="shrink-0 text-slate-400" />
    </button>
  );
}

function NotificationToggle({ title, description, checked, disabled, onChange }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60">
      <div className="pr-4">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      <Toggle
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        label={title}
      />
    </div>
  );
}

function Toggle({ checked, disabled = false, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? "bg-green-600" : "bg-slate-300 dark:bg-slate-700"
      } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

function PasswordInput({
  id,
  label,
  name,
  value,
  onChange,
  visible,
  onToggle,
  disabled,
  autoComplete,
  placeholder,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          name={name}
          value={value}
          onChange={onChange}
          disabled={disabled}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 pr-12 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-label={
            visible
              ? `Hide ${label.toLowerCase()}`
              : `Show ${label.toLowerCase()}`
          }
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

export default StudentSettings;

