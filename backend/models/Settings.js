const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "bakery_settings", unique: true },
    bakeryName: { type: String, default: "SweetSpot" },
    email: { type: String, default: "[TO BE PROVIDED]" },
    phone: { type: String, default: "[TO BE PROVIDED]" },
    address: { type: String, default: "[TO BE PROVIDED]" },
    hours: { type: String, default: "Tuesday – Sunday · 10:00 AM – 8:00 PM" },
    codEnabled: { type: Boolean, default: true },
  },
  { timestamps: true },
);

module.exports = mongoose.models.Settings || mongoose.model("Settings", settingsSchema);
