import api from "./api";

const studentHubService = {
  // Chapter Tests
  getChapters: async () => {
    const { data } = await api.get("/student/hub/chapters");
    return data?.data || { subjects: [], chapters: [] };
  },

  getChapterQuestions: async ({ subject, chapter, limit = 10 }) => {
    const { data } = await api.get("/student/hub/chapters/questions", {
      params: { subject, chapter, limit },
    });
    return data?.data || { questions: [], bookmarkedIds: [] };
  },

  // Current Affairs
  getCurrentAffairs: async ({ category = "All", search = "" } = {}) => {
    const { data } = await api.get("/student/hub/current-affairs", {
      params: { category, search },
    });
    return data?.data?.items || [];
  },

  createCurrentAffair: async (payload) => {
    const { data } = await api.post("/student/hub/current-affairs", payload);
    return data?.data;
  },

  deleteCurrentAffair: async (id) => {
    const { data } = await api.delete(`/student/hub/current-affairs/${id}`);
    return data;
  },

  downloadCurrentAffairsTemplate: async () => {
    const response = await api.get("/student/hub/current-affairs/bulk/template", {
      responseType: "blob",
    });
    return response;
  },

  bulkImportCurrentAffairs: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await api.post("/student/hub/current-affairs/bulk/import", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return data;
  },

  // Leaderboard
  getLeaderboard: async (snapshotId = "") => {
    const { data } = await api.get("/student/hub/leaderboard", {
      params: snapshotId ? { snapshotId } : {},
    });
    return (
      data?.data || {
        mode: "overall",
        totalParticipants: 0,
        leaderboard: [],
        currentUserEntry: null,
        availableTests: [],
      }
    );
  },

  // Bookmarked / Saved Questions
  getBookmarks: async () => {
    const { data } = await api.get("/student/hub/bookmarks");
    return data?.data?.items || [];
  },

  toggleBookmark: async (questionId) => {
    const { data } = await api.post("/student/hub/bookmarks/toggle", {
      questionId,
    });
    return data?.data;
  },
  // Auto Mistake Notebook
  getMistakes: async ({ subject = "All", chapter = "All", status = "ALL" } = {}) => {
    const { data } = await api.get("/student/hub/mistakes", {
      params: { subject, chapter, status },
    });
    return (
      data?.data || {
        summary: {
          activeCount: 0,
          masteredCount: 0,
          totalTracked: 0,
          clearedPercentage: 0,
          streakTarget: 2,
        },
        subjects: [],
        chapters: [],
        items: [],
      }
    );
  },

  logMistakeAttempt: async ({ questionId, selectedAnswer = null, sourceType = "CHAPTER_TEST" }) => {
    const { data } = await api.post("/student/hub/mistakes/log", {
      questionId,
      selectedAnswer,
      sourceType,
    });
    return data?.data;
  },

  submitMistakeReview: async ({ questionId, selectedAnswer, isCorrect }) => {
    const { data } = await api.post("/student/hub/mistakes/review", {
      questionId,
      selectedAnswer,
      isCorrect,
    });
    return data?.data;
  },

  toggleMistakeStatus: async (questionId) => {
    const { data } = await api.post(`/student/hub/mistakes/${questionId}/toggle`);
    return data?.data;
  },
};

export default studentHubService;
