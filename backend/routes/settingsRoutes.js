const express = require("express");
const { getSettings, updateSettings } = require("../controllers/settingsController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

const router = express.Router();

router.get("/", getSettings);
router.put("/", requireAuth, requireAdmin, updateSettings);

module.exports = router;
