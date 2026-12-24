const store = require("../data/store");
const { CAKE_SHAPES } = require("../models/Enquiry");

/**
 * POST /api/enquiries
 * Supports both general contact enquiries and custom cake enquiries (with optional reference image).
 */
async function createEnquiry(req, res, next) {
  try {
    const {
      type = "contact",
      name,
      email = "",
      phone = "",
      productName = "",
      flavour = "",
      shape = "",
      approximateSize = "",
      preferredDeliveryDate = "",
      designRequirements = "",
      message = "",
    } = req.body || {};

    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Name is required." });
    }
    if (!String(phone).trim() && !String(email).trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Please provide a phone number or email address." });
    }

    if (type === "custom-cake") {
      if (!flavour || !shape) {
        return res.status(400).json({
          success: false,
          message: "Please select both a cake flavour and cake shape for custom enquiries.",
        });
      }
      if (!String(designRequirements).trim() && !String(message).trim()) {
        return res.status(400).json({
          success: false,
          message: "Please describe your custom cake design requirements.",
        });
      }
    } else if (!String(message).trim()) {
      return res.status(400).json({ success: false, message: "Enquiry message is required." });
    }

    const referenceImageUrl = req.file ? `/uploads/${req.file.filename}` : "";

    const enquiry = await store.createEnquiry({
      type: type === "custom-cake" ? "custom-cake" : "contact",
      userId: req.user ? req.user.id : null,
      name: String(name).trim(),
      email: String(email).trim(),
      phone: String(phone).trim(),
      productName: String(productName).trim(),
      flavour: String(flavour).trim(),
      shape: String(shape).trim(),
      approximateSize: String(approximateSize).trim(),
      preferredDeliveryDate: String(preferredDeliveryDate).trim(),
      designRequirements: String(designRequirements).trim(),
      referenceImageUrl,
      message: String(message || designRequirements).trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully! Our team will contact you shortly.",
      enquiry,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/enquiries/:id (public receipt lookup by id or referenceId)
 */
async function getEnquiryById(req, res, next) {
  try {
    const enquiry = await store.findEnquiryById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found." });
    }
    return res.status(200).json({ success: true, enquiry });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/enquiries (admin only)
 */
async function getEnquiries(_req, res, next) {
  try {
    const enquiries = await store.listEnquiries();
    const unseenCount = enquiries.filter((e) => !e.seenByAdmin).length;
    res.status(200).json({
      success: true,
      count: enquiries.length,
      unseenCount,
      cakeShapes: CAKE_SHAPES,
      enquiries,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/enquiries/:id (admin only)
 */
async function updateEnquiry(req, res, next) {
  try {
    const { status, internalNotes, quotedPrice, seenByAdmin } = req.body || {};
    const updates = {};

    if (status !== undefined) updates.status = status;
    if (internalNotes !== undefined) updates.internalNotes = String(internalNotes).trim();
    if (seenByAdmin !== undefined) updates.seenByAdmin = Boolean(seenByAdmin);
    if (quotedPrice !== undefined) {
      updates.quotedPrice = quotedPrice === "" || quotedPrice === null ? null : Number(quotedPrice);
    }

    const updated = await store.updateEnquiry(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Enquiry not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Enquiry updated.",
      enquiry: updated,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { createEnquiry, getEnquiryById, getEnquiries, updateEnquiry };
