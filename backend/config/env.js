const dotenv = require("dotenv");

dotenv.config();

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:8080",
  mongodbUri: (process.env.MONGODB_URI || "").trim(),
  jwtSecret: process.env.JWT_SECRET || "sweetspot_dev_jwt_secret_change_in_production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  adminEmail: process.env.ADMIN_EMAIL || "admin@sweetspot.local",
  adminPassword: process.env.ADMIN_PASSWORD || "SweetSpotAdmin@2026",
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || "").trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || "").trim(),
};

module.exports = config;
