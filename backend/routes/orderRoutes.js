const express = require("express");
const {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} = require("../controllers/orderController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/", requireAuth, createOrder);
router.get("/my", requireAuth, getMyOrders);
router.get("/", requireAuth, requireAdmin, getAllOrders);
router.put("/:id/status", requireAuth, requireAdmin, updateOrderStatus);

module.exports = router;
