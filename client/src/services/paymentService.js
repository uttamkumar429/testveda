import api from "./api";

const paymentService = {
  // 1. Individual Mock Test (One-Time)
  async createOrder(snapshotId) {
    const { data } = await api.post("/student/payments/order", { snapshotId });
    return data;
  },

  async verifyPayment(payload) {
    const { data } = await api.post("/student/payments/verify", payload);
    return data;
  },

  // 2. Test Series Bundle (One-Time)
  async createSeriesOrder(testSeriesId) {
    const { data } = await api.post("/student/payments/series/order", {
      testSeriesId,
    });
    return data;
  },

  async verifySeriesPayment(payload) {
    const { data } = await api.post("/student/payments/series/verify", payload);
    return data;
  },

  async getPurchasedSeries() {
    const { data } = await api.get("/student/payments/series/purchased");
    return data;
  },

  // 3. RankPe Pass (One-Time 6M / 1Y — No Monthly Auto-Debit)
  async createPassOrder(plan = "PASS_6M") {
    const { data } = await api.post("/student/payments/pass/order", { plan });
    return data;
  },

  async verifyPassPayment(payload) {
    const { data } = await api.post("/student/payments/pass/verify", payload);
    return data;
  },

  async getPassStatus() {
    const { data } = await api.get("/student/payments/pass/status");
    return data;
  },

  // Backward-compatible aliases
  async createSubscriptionOrder(plan = "PASS_6M") {
    return this.createPassOrder(plan);
  },

  async verifySubscriptionPayment(payload) {
    return this.verifyPassPayment(payload);
  },

  async getSubscriptionStatus() {
    return this.getPassStatus();
  },
};

export default paymentService;
