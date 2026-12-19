import api from "./api";

const adminManagementService = {
  async getAdmins() {
    const response = await api.get("/admin/admins");
    return response.data;
  },

  async createAdmin(payload) {
    const response = await api.post("/admin/admins", payload);
    return response.data;
  },

  async deleteAdmin(adminId) {
    const response = await api.delete(`/admin/admins/${adminId}`);
    return response.data;
  },
};

export default adminManagementService;
