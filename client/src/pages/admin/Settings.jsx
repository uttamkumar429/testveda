import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import { toast } from "sonner";

import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import authService from "../../services/authService";
import adminManagementService from "../../services/adminManagementService";

import {
  fetchSettings,
  updatePassPercentage,
} from "../../redux/adminSettings/settingsThunk";

import {
  clearSettingsError,
  resetUpdateSuccess,
} from "../../redux/adminSettings/settingsSlice";

import {
  selectPassPercentage,
  selectSettingsLoading,
  selectSettingsUpdating,
  selectSettingsError,
  selectSettingsUpdateError,
  selectSettingsUpdateSuccess,
} from "../../redux/adminSettings/settingsSelectors";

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

function Settings() {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth?.user);

  const passPercentage = useSelector(selectPassPercentage);
  const loading = useSelector(selectSettingsLoading);
  const updating = useSelector(selectSettingsUpdating);
  const error = useSelector(selectSettingsError);
  const updateError = useSelector(selectSettingsUpdateError);
  const updateSuccess = useSelector(selectSettingsUpdateSuccess);

  const [passPercentageInput, setPassPercentageInput] = useState("33");

  // ======================================
  // CHANGE PASSWORD STATE
  // ======================================

  const [passwordForm, setPasswordForm] = useState({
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

  // ======================================
  // ADMIN TEAM MANAGEMENT STATE
  // ======================================

  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [deletingAdminId, setDeletingAdminId] = useState(null);
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [adminFormError, setAdminFormError] = useState("");

  // ======================================
  // FETCH SETTINGS & ADMINS
  // ======================================

  useEffect(() => {
    dispatch(fetchSettings());
  }, [dispatch]);

  const loadAdmins = useCallback(async () => {
    try {
      setLoadingAdmins(true);
      const response = await adminManagementService.getAdmins();
      setAdmins(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to load admin accounts."
      );
    } finally {
      setLoadingAdmins(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPassPercentageInput(String(passPercentage));
  }, [passPercentage]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearSettingsError());
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (updateError) {
      toast.error(updateError);
      dispatch(clearSettingsError());
    }
  }, [updateError, dispatch]);

  useEffect(() => {
    if (updateSuccess) {
      toast.success("Pass percentage updated successfully.");
      dispatch(resetUpdateSuccess());
    }
  }, [updateSuccess, dispatch]);

  // ======================================
  // HANDLE PASS PERCENTAGE SAVE
  // ======================================

  const handleSavePassPercentage = async (event) => {
    event.preventDefault();

    const value = Number(passPercentageInput);

    if (!Number.isFinite(value)) {
      toast.error("Please enter a valid percentage.");
      return;
    }

    if (value < 0 || value > 100) {
      toast.error("Pass percentage must be between 0 and 100.");
      return;
    }

    if (value === passPercentage) {
      toast.info("No changes to save.");
      return;
    }

    try {
      await dispatch(updatePassPercentage(value)).unwrap();
    } catch {
      // Error toast handled by Redux state.
    }
  };

  // ======================================
  // HANDLE ADMIN PASSWORD CHANGE
  // ======================================

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (changingPassword) return;

    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    const strengthError = validateStrongPassword(newPassword);
    if (strengthError) {
      setPasswordError(strengthError);
      return;
    }

    try {
      setChangingPassword(true);
      setPasswordError("");

      await authService.changePassword({
        currentPassword,
        newPassword,
      });

      toast.success("Admin password updated successfully.");
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to change password.";
      setPasswordError(message);
      toast.error(message);
    } finally {
      setChangingPassword(false);
    }
  };

  // ======================================
  // HANDLE CREATE NEW ADMIN
  // ======================================

  const handleCreateAdmin = async (event) => {
    event.preventDefault();
    if (creatingAdmin) return;

    const fullName = newAdminForm.fullName.trim();
    const email = newAdminForm.email.trim();
    const phone = newAdminForm.phone.trim();
    const password = newAdminForm.password;

    if (!fullName || !email || !phone || !password) {
      setAdminFormError("Please fill in all admin details.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAdminFormError("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      setAdminFormError("Phone number must be 10 digits.");
      return;
    }

    const strengthError = validateStrongPassword(password);
    if (strengthError) {
      setAdminFormError(strengthError);
      return;
    }

    try {
      setCreatingAdmin(true);
      setAdminFormError("");

      await adminManagementService.createAdmin({
        fullName,
        email,
        phone,
        password,
      });

      toast.success("New admin account created successfully.");
      setNewAdminForm({
        fullName: "",
        email: "",
        phone: "",
        password: "",
      });
      loadAdmins();
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create admin account.";
      setAdminFormError(message);
      toast.error(message);
    } finally {
      setCreatingAdmin(false);
    }
  };

  // ======================================
  // HANDLE DELETE ADMIN
  // ======================================

  const handleDeleteAdmin = async (admin) => {
    if (!admin?._id || deletingAdminId) return;

    const confirmed = window.confirm(
      `Remove admin access for ${admin.fullName} (${admin.email})?`
    );
    if (!confirmed) return;

    try {
      setDeletingAdminId(admin._id);
      await adminManagementService.deleteAdmin(admin._id);
      toast.success("Admin account removed.");
      loadAdmins();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to remove admin account."
      );
    } finally {
      setDeletingAdminId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8">
        {/* ==================================
            HEADER
        ================================== */}

        <div>
          <p className="text-sm font-medium text-blue-600">
            Administration
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Settings
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Manage examination rules, update your admin password, and add or
            manage admin team accounts.
          </p>
        </div>

        {/* ==================================
            EXAMINATION SETTINGS
        ================================== */}

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-200 p-5 sm:p-6">
            <div className="rounded-xl bg-blue-50 p-3">
              <SettingsIcon size={22} className="text-blue-600" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
                Examination Settings
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Configure how exam results are evaluated.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <form onSubmit={handleSavePassPercentage} className="max-w-xl">
              <div>
                <label
                  htmlFor="passPercentage"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Pass Percentage
                </label>

                <p className="mt-1 text-sm text-slate-500">
                  Students must achieve at least this percentage to pass an exam.
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <input
                    id="passPercentage"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={passPercentageInput}
                    onChange={(event) =>
                      setPassPercentageInput(event.target.value)
                    }
                    disabled={loading || updating}
                    className="w-36 rounded-xl border border-slate-300 px-4 py-3 text-lg font-semibold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100 sm:w-40"
                  />

                  <span className="text-lg font-semibold text-slate-500">%</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || updating}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
              >
                <Save size={18} />
                {updating ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        </section>

        {/* ==================================
            CURRENT VALUE
        ================================== */}

        <section className="rounded-2xl border border-green-200 bg-green-50 p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-green-600" />

            <div>
              <h2 className="font-semibold text-green-800">
                Current Pass Percentage
              </h2>

              <p className="mt-1 text-sm text-green-700">
                The current system threshold is{" "}
                <span className="font-bold">{passPercentage}%</span>.
              </p>
            </div>
          </div>
        </section>

        {/* ==================================
            ADMIN ACCOUNT SECURITY (CHANGE PASSWORD)
        ================================== */}

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-200 p-5 sm:p-6">
            <div className="rounded-xl bg-orange-50 p-3">
              <Lock size={22} className="text-orange-600" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
                Change Admin Password
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Update your own admin login password anytime without technical
                help.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <form
              onSubmit={handleChangePassword}
              className="max-w-xl space-y-4"
            >
              {[
                {
                  id: "admin-current-password",
                  key: "current",
                  name: "currentPassword",
                  label: "Current Password",
                  placeholder: "Enter current password",
                },
                {
                  id: "admin-new-password",
                  key: "new",
                  name: "newPassword",
                  label: "New Password",
                  placeholder: "Enter strong new password",
                },
                {
                  id: "admin-confirm-password",
                  key: "confirm",
                  name: "confirmPassword",
                  label: "Confirm New Password",
                  placeholder: "Re-enter new password",
                },
              ].map((field) => (
                <div key={field.name}>
                  <label
                    htmlFor={field.id}
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    {field.label}
                  </label>

                  <div className="relative">
                    <input
                      id={field.id}
                      type={showPasswords[field.key] ? "text" : "password"}
                      value={passwordForm[field.name]}
                      onChange={(e) => {
                        setPasswordForm((prev) => ({
                          ...prev,
                          [field.name]: e.target.value,
                        }));
                        setPasswordError("");
                      }}
                      disabled={changingPassword}
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPasswords((prev) => ({
                          ...prev,
                          [field.key]: !prev[field.key],
                        }))
                      }
                      aria-label={`Toggle ${field.label}`}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                    >
                      {showPasswords[field.key] ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              ))}

              <p className="text-xs text-slate-500">
                Minimum 8 characters with uppercase, lowercase, number, and
                special character.
              </p>

              {passwordError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-600">
                  {passwordError}
                </div>
              )}

              <button
                type="submit"
                disabled={changingPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ShieldCheck size={18} />
                {changingPassword ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          </div>
        </section>

        {/* ==================================
            MANAGE ADMIN TEAM ACCOUNTS
        ================================== */}

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 border-b border-slate-200 p-5 sm:p-6">
            <div className="rounded-xl bg-indigo-50 p-3">
              <Users size={22} className="text-indigo-600" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
                Admin Team Accounts
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Add new administrators for your institute or remove access when
                no longer needed.
              </p>
            </div>
          </div>

          <div className="grid gap-8 p-5 sm:p-6 lg:grid-cols-2">
            {/* Create Admin Form */}
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-800">
                <UserPlus size={18} className="text-blue-600" />
                Add New Admin
              </h3>

              <div>
                <label
                  htmlFor="new-admin-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="new-admin-name"
                  type="text"
                  value={newAdminForm.fullName}
                  onChange={(e) => {
                    setNewAdminForm((prev) => ({
                      ...prev,
                      fullName: e.target.value,
                    }));
                    setAdminFormError("");
                  }}
                  placeholder="Enter admin full name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-admin-email"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="new-admin-email"
                  type="email"
                  value={newAdminForm.email}
                  onChange={(e) => {
                    setNewAdminForm((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }));
                    setAdminFormError("");
                  }}
                  placeholder="admin@institute.com"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-admin-phone"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Mobile Number (10 digits)
                </label>
                <input
                  id="new-admin-phone"
                  type="tel"
                  value={newAdminForm.phone}
                  onChange={(e) => {
                    setNewAdminForm((prev) => ({
                      ...prev,
                      phone: e.target.value,
                    }));
                    setAdminFormError("");
                  }}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="new-admin-password"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Initial Password
                </label>
                <div className="relative">
                  <input
                    id="new-admin-password"
                    type={showNewAdminPassword ? "text" : "password"}
                    value={newAdminForm.password}
                    onChange={(e) => {
                      setNewAdminForm((prev) => ({
                        ...prev,
                        password: e.target.value,
                      }));
                      setAdminFormError("");
                    }}
                    placeholder="Strong password (8+ chars)"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 pr-12 text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewAdminPassword((prev) => !prev)}
                    aria-label="Toggle initial password"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    {showNewAdminPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {adminFormError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {adminFormError}
                </div>
              )}

              <button
                type="submit"
                disabled={creatingAdmin}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                <UserPlus size={18} />
                {creatingAdmin ? "Creating Admin..." : "Create Admin Account"}
              </button>
            </form>

            {/* Existing Admins List */}
            <div>
              <h3 className="mb-4 text-base font-semibold text-slate-800">
                Existing Admins ({admins.length})
              </h3>

              {loadingAdmins ? (
                <div className="space-y-3">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-20 animate-pulse rounded-xl bg-slate-100"
                    />
                  ))}
                </div>
              ) : admins.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                  No admin accounts found.
                </p>
              ) : (
                <div className="space-y-3">
                  {admins.map((admin) => {
                    const isSelf =
                      String(admin._id) ===
                      String(currentUser?.id || currentUser?._id || "");

                    return (
                      <div
                        key={admin._id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-semibold text-slate-900">
                              {admin.fullName}
                            </p>
                            {isSelf && (
                              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                                You
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-sm text-slate-500">
                            {admin.email}
                          </p>
                          <p className="text-xs text-slate-400">
                            {admin.phone} • ID: {admin.userId}
                          </p>
                        </div>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAdmin(admin)}
                            disabled={deletingAdminId === admin._id}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 size={15} />
                            {deletingAdminId === admin._id
                              ? "Removing..."
                              : "Remove"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

export default Settings;