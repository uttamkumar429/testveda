import { useEffect, useState } from "react";

function EditProfileModal({
  isOpen,
  onClose,
  profile,
  onSave,
  loading,
}) {
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    dob: "",
    gender: "",
    education: "",
    state: "",
    district: "",
    preferredExam: "",
    bio: "",
  });

  useEffect(() => {
    if (profile) {
      // Intentional synchronization of profile data into local form state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData({
        fullName: profile.fullName || "",
        phone: profile.phone || "",
        dob: profile.dob
          ? profile.dob.substring(0, 10)
          : "",
        gender: profile.gender || "",
        education: profile.education || "",
        state: profile.state || "",
        district: profile.district || "",
        preferredExam: profile.preferredExam || "",
        bio: profile.bio || "",
      });
    }
  }, [profile]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b p-6">
          <h2 className="text-2xl font-semibold">
            Edit Profile
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-2xl text-gray-500 transition hover:text-red-500"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-5 p-6 md:grid-cols-2">
            {/* Full Name */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Full Name
              </label>

              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Phone Number
              </label>

              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                maxLength={10}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Date of Birth */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Date of Birth
              </label>

              <input
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Gender */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Gender
              </label>

              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Education */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Education
              </label>

              <select
                name="education"
                value={formData.education}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              >
                <option value="">Select Education</option>
                <option value="10th">10th</option>
                <option value="11th">11th</option>
                <option value="12th">12th</option>
                <option value="Graduate">Graduate</option>
                <option value="B.Tech">B.Tech</option>
                <option value="B.Sc">B.Sc</option>
                <option value="B.A">B.A</option>
              </select>
            </div>

            {/* State */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                State
              </label>

              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* District */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                District
              </label>

              <input
                type="text"
                name="district"
                value={formData.district}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Exam Preference */}
            <div className="relative">
            <label className="mb-2 block text-sm font-medium text-gray-700">
                Exam Preference
            </label>

            <select
                name="preferredExam"
                value={formData.preferredExam}
                onChange={handleChange}
                className="w-full appearance-none rounded-lg border border-gray-300 bg-white px-4 py-3 pr-10 text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
                <option value="">Select Exam Preference</option>

                <option value="SSC - MTS">SSC - MTS</option>
                <option value="SSC - CHSL">SSC - CHSL</option>
                <option value="SSC - CGL">SSC - CGL</option>
                <option value="SSC - STENO">SSC - STENO</option>

                <option value="Banking">Banking</option>

                <option value="Railway - Group D">
                Railway - Group D
                </option>

                <option value="Railway - NTPC">
                Railway - NTPC
                </option>

                <option value="Railway - ALP">
                Railway - ALP
                </option>

                <option value="State Police Exam">
                State Police Exam
                </option>

                <option value="Defence Exam">
                Defence Exam
                </option>
            </select>

            <div className="pointer-events-none absolute right-4 top-[42px] text-gray-500">
                ▼
            </div>
            </div>

            {/* Bio */}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Bio
              </label>

              <textarea
                rows={4}
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-4 border-t p-6">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 transition hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditProfileModal;