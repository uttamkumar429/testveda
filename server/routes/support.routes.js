const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const supportController = require("../controllers/support.controller");

// Student routes
router.post(
  "/tickets",
  protect,
  authorize("student"),
  supportController.createTicket
);

router.get(
  "/tickets/my",
  protect,
  authorize("student"),
  supportController.getMyTickets
);

// Admin routes
router.get(
  "/admin/tickets",
  protect,
  authorize("admin", "superAdmin"),
  supportController.getAllTickets
);

router.patch(
  "/admin/tickets/:id",
  protect,
  authorize("admin", "superAdmin"),
  supportController.replyToTicket
);

router.delete(
  "/admin/tickets/:id",
  protect,
  authorize("admin", "superAdmin"),
  supportController.deleteTicket
);

module.exports = router;
