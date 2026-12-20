import api from "./api";

const testSeriesService = {
  getSeriesList: async ({ examCategory = "All", search = "" } = {}) => {
    const params = {};
    if (examCategory && examCategory !== "All") {
      params.examCategory = examCategory;
    }
    if (search.trim()) {
      params.search = search.trim();
    }
    const { data } = await api.get("/test-series", { params });
    return (
      data?.data || {
        items: [],
        categories: [],
        preferredExam: "",
      }
    );
  },

  getSeriesDetail: async (id) => {
    const { data } = await api.get(`/test-series/${id}`);
    return data?.data || null;
  },

  adminGetAllSeries: async () => {
    const { data } = await api.get("/test-series/admin/all");
    return (
      data?.data || {
        items: [],
        availableSnapshots: [],
      }
    );
  },

  adminCreateSeries: async (payload) => {
    const { data } = await api.post("/test-series/admin", payload);
    return data?.data;
  },

  adminUpdateSeries: async (id, payload) => {
    const { data } = await api.patch(`/test-series/admin/${id}`, payload);
    return data?.data;
  },

  adminDeleteSeries: async (id) => {
    const { data } = await api.delete(`/test-series/admin/${id}`);
    return data;
  },
};

export default testSeriesService;
