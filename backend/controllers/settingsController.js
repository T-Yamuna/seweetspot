const store = require("../data/store");

async function getSettings(_req, res, next) {
  try {
    const settings = await store.getSettings();
    res.status(200).json({ success: true, settings });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { bakeryName, email, phone, address, hours, codEnabled } = req.body || {};
    const updates = {};
    if (bakeryName !== undefined) updates.bakeryName = String(bakeryName).trim() || "SweetSpot";
    if (email !== undefined) updates.email = String(email).trim() || "[TO BE PROVIDED]";
    if (phone !== undefined) updates.phone = String(phone).trim() || "[TO BE PROVIDED]";
    if (address !== undefined) updates.address = String(address).trim() || "[TO BE PROVIDED]";
    if (hours !== undefined) updates.hours = String(hours).trim();
    if (codEnabled !== undefined) updates.codEnabled = Boolean(codEnabled);

    const settings = await store.updateSettings(updates);
    res.status(200).json({
      success: true,
      message: "Bakery contact settings updated.",
      settings,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSettings, updateSettings };
