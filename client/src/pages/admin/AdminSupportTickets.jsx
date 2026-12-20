import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Trash2,
  User,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import supportService from "../../services/supportService";

const CATEGORIES = [
  "All",
  "Payment & Subscription",
  "Exam & Result",
  "Question Error",
  "Account & Login",
  "Technical Issue",
  "Other",
];

const STATUS_BADGE = {
  open: "bg-amber-100 text-amber-800 border-amber-200",
  in_progress: "bg-blue-100 text-blue-800 border-blue-200",
  resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

const PRIORITY_BADGE = {
  low: "bg-slate-100 text-slate-600",
  normal: "bg-indigo-50 text-indigo-700",
  high: "bg-red-100 text-red-700 font-semibold",
};

function AdminSupportTickets() {
  const [tickets, setTickets] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    open: 0,
    in_progress: 0,
    resolved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [selectedId, setSelectedId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyStatus, setReplyStatus] = useState("resolved");
  const [saving, setSaving] = useState(false);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const data = await supportService.getAllTickets({
        status: statusFilter,
        category: categoryFilter,
        search,
      });
      setTickets(data.items || []);
      setCounts(
        data.counts || { total: 0, open: 0, in_progress: 0, resolved: 0 }
      );
    } catch {
      toast.error("Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [statusFilter, categoryFilter]);

  const handleOpenReply = (ticket) => {
    if (selectedId === ticket._id) {
      setSelectedId("");
      return;
    }
    setSelectedId(ticket._id);
    setReplyText(ticket.adminReply || "");
    setReplyStatus(ticket.status === "open" ? "resolved" : ticket.status);
  };

  const handleSaveReply = async (ticketId) => {
    try {
      setSaving(true);
      await supportService.replyToTicket(ticketId, {
        status: replyStatus,
        adminReply: replyText,
      });
      toast.success("Ticket updated and reply saved!");
      setSelectedId("");
      await loadTickets();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update ticket.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ticketId) => {
    if (!window.confirm("Delete this support ticket permanently?")) return;
    try {
      await supportService.deleteTicket(ticketId);
      toast.success("Ticket deleted.");
      await loadTickets();
    } catch {
      toast.error("Failed to delete ticket.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
              <LifeBuoy className="text-blue-600" size={26} />
              <span>Support Tickets</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review student queries, reply with solutions, and mark tickets resolved.
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total Tickets</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {counts.total}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
            <p className="flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <AlertCircle size={14} /> Open
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-900">
              {counts.open}
            </p>
          </div>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 shadow-xs">
            <p className="flex items-center gap-1.5 text-xs font-medium text-blue-800">
              <Clock size={14} /> In Progress
            </p>
            <p className="mt-1 text-2xl font-bold text-blue-900">
              {counts.in_progress}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 size={14} /> Resolved
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {counts.resolved}
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadTickets();
              }}
              placeholder="Search by ticket code, student name, email, or subject..."
              className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadTickets}
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Search
          </button>
        </div>

        {/* Ticket List */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No support tickets match the current filter.
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => {
              const isExpanded = selectedId === ticket._id;
              return (
                <div
                  key={ticket._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {ticket.ticketCode}
                        </span>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {ticket.category}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs uppercase ${
                            PRIORITY_BADGE[ticket.priority] ||
                            PRIORITY_BADGE.normal
                          }`}
                        >
                          {ticket.priority}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(ticket.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900">
                        {ticket.subject}
                      </h3>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <User size={13} />
                        <span className="font-medium text-slate-700">
                          {ticket.student?.fullName || "Student"}
                        </span>
                        {ticket.student?.email && (
                          <span>({ticket.student.email})</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                          STATUS_BADGE[ticket.status] || STATUS_BADGE.open
                        }`}
                      >
                        {ticket.status.replace("_", " ")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenReply(ticket)}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        {isExpanded ? "Close" : "Reply / Update"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(ticket._id)}
                        title="Delete ticket"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-line rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                    {ticket.message}
                  </p>

                  {ticket.adminReply && !isExpanded && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-sm text-slate-800">
                      <span className="text-xs font-semibold text-emerald-800">
                        Your Reply:
                      </span>
                      <p className="mt-1 whitespace-pre-line">
                        {ticket.adminReply}
                      </p>
                    </div>
                  )}

                  {isExpanded && (
                    <div className="mt-4 space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-700">
                          Admin Reply to Student
                        </label>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">Status:</span>
                          <select
                            value={replyStatus}
                            onChange={(e) => setReplyStatus(e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium outline-none focus:border-blue-500"
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </div>
                      </div>

                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write your solution or update for the student..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId("")}
                          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleSaveReply(ticket._id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          <Send size={14} />
                          <span>
                            {saving ? "Saving..." : "Save Reply & Update"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default AdminSupportTickets;
