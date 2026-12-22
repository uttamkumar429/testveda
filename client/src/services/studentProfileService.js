import api from "./api";

const PROFILE_BASE_URL = "/profile";

const studentProfileService = {
  async getProfile() {
    const response = await api.get(PROFILE_BASE_URL);
    return response.data.data;
  },

  async updateProfile(profileData) {
    const response = await api.put(`${PROFILE_BASE_URL}/update`, profileData);
    return response.data.data;
  },

  async uploadProfilePhoto(formData) {
    const response = await api.patch(`${PROFILE_BASE_URL}/photo`, formData, {
      headers: {
        "Content-Type": undefined,
      },
    });
    return response.data.data;
  },
};

export default studentProfileService;
