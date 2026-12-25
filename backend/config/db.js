const mongoose = require("mongoose");
const config = require("./env");

let dbConnected = false;

function isConfiguredMongoUri(uri) {
  if (!uri) return false;
  if (uri.includes("<username>") || uri.includes("<password>") || uri.includes("<cluster>")) {
    return false;
  }
  return uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://");
}

async function connectDB() {
  if (!isConfiguredMongoUri(config.mongodbUri)) {
    dbConnected = false;
    console.warn(
      "[SweetSpot DB] MONGODB_URI is not configured. Running in TEMPORARY IN-MEMORY DEVELOPMENT MODE. Data will reset on server restart.",
    );
    return false;
  }

  try {
    await mongoose.connect(config.mongodbUri, {
      family: 4,
      serverSelectionTimeoutMS: 15000,
    });
    dbConnected = true;
    console.log("[SweetSpot DB] Connected to MongoDB Atlas.");
    return true;
  } catch (error) {
    dbConnected = false;
    console.error("[SweetSpot DB] MongoDB connection failed:", error.message);
    console.warn(
      "[SweetSpot DB] Falling back to TEMPORARY IN-MEMORY DEVELOPMENT MODE. Data will reset on server restart.",
    );
    return false;
  }
}

function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isDbConnected };
