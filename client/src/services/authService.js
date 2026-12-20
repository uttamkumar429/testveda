import api from "./api";

class AuthService {
  // =========================================
  // STUDENT / ADMIN LOGIN
  // =========================================

  async googleLogin(credential) {
    const response = await api.post("/auth/google", { credential });
    return response.data;
  }

  async login(credentials) {
    const response = await api.post(
      "/auth/login",
      credentials
    );

    return response.data;
  }

  // =========================================
  // STUDENT REGISTER
  // =========================================

  async register(payload) {
    const response = await api.post(
      "/auth/register",
      payload
    );

    return response.data;
  }

  // =========================================
  // VERIFY STUDENT OTP
  // =========================================

  async verifyOtp(payload) {
    const response = await api.post(
      "/auth/verify-otp",
      payload
    );

    return response.data;
  }

  // =========================================
  // FORGOT PASSWORD VIA OTP
  // =========================================

  async checkResetPhone(phone) {
    const response = await api.post(
      "/auth/forgot-password/check",
      { phone }
    );

    return response.data;
  }

  async resetPasswordWithOtp(payload) {
    const response = await api.post(
      "/auth/reset-password",
      payload
    );

    return response.data;
  }

  // =========================================
  // CHANGE PASSWORD
  // =========================================

  async changePassword(payload) {
    const response = await api.post(
      "/auth/change-password",
      payload
    );

    return response.data;
  }
}

const authService = new AuthService();

export default authService;