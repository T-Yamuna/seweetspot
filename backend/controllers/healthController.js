const { isDbConnected } = require("../config/db");

/**
 * Returns server health status and active storage mode (mongodb vs memory-dev).
 */
function getHealthStatus(_req, res) {
  const connected = isDbConnected();
  res.status(200).json({
    status: "ok",
    service: "SweetSpot Bakery API",
    environment: process.env.NODE_ENV || "development",
    storageMode: connected ? "mongodb" : "memory-dev",
    persistentStorage: connected,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
}

module.exports = { getHealthStatus };
