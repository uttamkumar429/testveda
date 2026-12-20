const SupportTicket = require("../models/SupportTicket");

const VALID_CATEGORIES = [
  "Payment & Subscription",
  "Exam & Result",
  "Question Error",
  "Account & Login",
  "Technical Issue",
  "Other",
];

const VALID_PRIORITIES = ["low", "normal", "high"];
const VALID_STATUSES = ["open", "in_progress", "resolved"];

const generateTicketCode = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TV-${year}-${rand}`;
};

// POST /api/support/tickets (Student)
exports.createTicket = async (req, res, next) => {
  try {
    const { subject, message, category, priority } = req.body || {};

    if (!subject || !String(subject).trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a subject for your issue.",
      });
    }

    if (!message || String(message).trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: "Please describe your issue in at least 10 characters.",
      });
    }

    const safeCategory = VALID_CATEGORIES.includes(category)
      ? category
      : "Other";
    const safePriority = VALID_PRIORITIES.includes(priority)
      ? priority
      : "normal";

    let ticketCode = generateTicketCode();
    for (let i = 0; i < 4; i++) {
      const exists = await SupportTicket.exists({ ticketCode });
      if (!exists) break;
      ticketCode = generateTicketCode();
    }

    const ticket = await SupportTicket.create({
      student: req.user._id,
      ticketCode,
      category: safeCategory,
      subject: String(subject).trim(),
      message: String(message).trim(),
      priority: safePriority,
    });

    return res.status(201).json({
      success: true,
      message: "Support ticket submitted successfully.",
      data: ticket,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/support/tickets/my (Student)
exports.getMyTickets = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { student: req.user._id };
    if (status && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }

    const tickets = await SupportTicket.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { items: tickets },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/support/admin/tickets (Admin / SuperAdmin)
exports.getAllTickets = async (req, res, next) => {
  try {
    const { status, category, search } = req.query;
    const filter = {};

    if (status && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (category && VALID_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    const [tickets, statusAgg] = await Promise.all([
      SupportTicket.find(filter)
        .populate("student", "fullName email phone")
        .populate("repliedBy", "fullName email")
        .sort({ createdAt: -1 })
        .lean(),
      SupportTicket.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const counts = { total: 0, open: 0, in_progress: 0, resolved: 0 };
    for (const row of statusAgg) {
      if (row._id && Object.prototype.hasOwnProperty.call(counts, row._id)) {
        counts[row._id] = row.count;
      }
      counts.total += row.count;
    }

    let items = tickets;
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      items = tickets.filter((t) => {
        const hay = [
          t.ticketCode,
          t.subject,
          t.message,
          t.category,
          t.student?.fullName,
          t.student?.email,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    return res.status(200).json({
      success: true,
      data: { items, counts },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/support/admin/tickets/:id (Admin / SuperAdmin)
exports.replyToTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminReply } = req.body || {};

    const ticket = await SupportTicket.findById(id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    if (status && VALID_STATUSES.includes(status)) {
      ticket.status = status;
    }

    if (typeof adminReply === "string") {
      ticket.adminReply = adminReply.trim();
      if (ticket.adminReply) {
        ticket.repliedBy = req.user._id;
        ticket.repliedAt = new Date();
      }
    }

    await ticket.save();

    const updated = await SupportTicket.findById(id)
      .populate("student", "fullName email phone")
      .populate("repliedBy", "fullName email")
      .lean();

    return res.status(200).json({
      success: true,
      message: "Ticket updated successfully.",
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/support/admin/tickets/:id (Admin / SuperAdmin)
exports.deleteTicket = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await SupportTicket.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Support ticket not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Ticket deleted successfully.",
    });
  } catch (err) {
    next(err);
  }
};
