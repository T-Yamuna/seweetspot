const express = require("express");
const {
  createEnquiry,
  getEnquiryById,
  getEnquiries,
  updateEnquiry,
} = require("../controllers/enquiryController");
const { optionalAuth, requireAuth, requireAdmin } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

router.post("/", optionalAuth, upload.single("referenceImage"), createEnquiry);
router.get("/", requireAuth, requireAdmin, getEnquiries);
router.get("/:id", getEnquiryById);
router.put("/:id", requireAuth, requireAdmin, updateEnquiry);

module.exports = router;
