const express = require("express");
const {
  registerCustomer,
  loginUser,
  loginAdmin,
  getMe,
  getCustomers,
} = require("../controllers/authController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.post("/register", registerCustomer);
router.post("/login", loginUser);
router.post("/admin/login", loginAdmin);
router.get("/me", requireAuth, getMe);
router.get("/customers", requireAuth, requireAdmin, getCustomers);

module.exports = router;
