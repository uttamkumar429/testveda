import api from "./api";

const supportService = {
  createTicket: async (payload) => {
    const { data } = await api.post("/support/tickets", payload);
    return data?.data;
  },

  getMyTickets: async (status = "") => {
    const { data } = await api.get("/support/tickets/my", {
      params: status ? { status } : {},
    });
    return data?.data?.items || [];
  },

  getAllTickets: async ({ status = "", category = "", search = "" } = {}) => {
    const params = {};
    if (status && status !== "all") params.status = status;
    if (category && category !== "All") params.category = category;
    if (search.trim()) params.search = search.trim();

    const { data } = await api.get("/support/admin/tickets", { params });
    return (
      data?.data || {
        items: [],
        counts: { total: 0, open: 0, in_progress: 0, resolved: 0 },
      }
    );
  },

  replyToTicket: async (id, payload) => {
    const { data } = await api.patch(`/support/admin/tickets/${id}`, payload);
    return data?.data;
  },

  deleteTicket: async (id) => {
    const { data } = await api.delete(`/support/admin/tickets/${id}`);
    return data;
  },
};

export default supportService;
