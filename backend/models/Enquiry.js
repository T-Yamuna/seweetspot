const mongoose = require("mongoose");

const CAKE_SHAPES = [
  "Round",
  "Square",
  "Heart",
  "Rectangle",
  "Number Cake",
  "Tier Cake",
  "Custom Shape",
];

const enquirySchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, unique: true },
    seenByAdmin: { type: Boolean, default: false },
    type: { type: String, enum: ["contact", "custom-cake"], default: "contact" },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    productName: { type: String, default: "", trim: true },
    flavour: { type: String, default: "", trim: true },
    shape: { type: String, default: "", trim: true },
    approximateSize: { type: String, default: "", trim: true },
    preferredDeliveryDate: { type: String, default: "", trim: true },
    designRequirements: { type: String, default: "", trim: true },
    referenceImageUrl: { type: String, default: "", trim: true },
    message: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["pending", "reviewed", "quoted", "confirmed", "rejected", "closed"],
      default: "pending",
    },
    internalNotes: { type: String, default: "", trim: true },
    quotedPrice: { type: Number, default: null },
  },
  { timestamps: true },
);

const Enquiry = mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);

module.exports = { Enquiry, CAKE_SHAPES };
