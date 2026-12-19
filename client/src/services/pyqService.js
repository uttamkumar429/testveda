import api from "./api";

const pyqService = {
  getPYQs: async (params = {}) => {
    const response = await api.get("/student/pyq", {
      params,
    });

    return response.data;
  },

  getPYQ: async (id) => {
    const response = await api.get(`/student/pyq/${id}`);

    return response.data;
  },
};

export default pyqService;