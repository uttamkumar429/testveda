import api from "./api";

const adminQuestionService = {
  getQuestions: async (params = {}) => {
    const response = await api.get("/questions", {
      params,
    });

    return response.data;
  },

  getQuestionMetadata: async () => {
    const response = await api.get("/questions/metadata");

    return response.data;
  },

  getQuestionById: async (id) => {
    const response = await api.get(`/questions/${id}`);

    return response.data;
  },

  createQuestion: async (data) => {
    const response = await api.post("/questions", data);

    return response.data;
  },

  updateQuestion: async (id, data) => {
    const response = await api.put(`/questions/${id}`, data);

    return response.data;
  },

  deleteQuestion: async (id) => {
    const response = await api.delete(`/questions/${id}`);

    return response.data;
  },

  downloadBulkTemplate: async () => {
    const response = await api.get("/questions/bulk/template", {
      responseType: "blob",
    });

    return response;
  },

  bulkImportQuestions: async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post("/questions/bulk/import", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },
};

export default adminQuestionService;