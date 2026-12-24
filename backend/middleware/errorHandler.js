/**
 * Global Express error-handling middleware.
 */
function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);
  const message = err.message || "Internal server error";

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && err.stack ? { stack: err.stack } : {}),
  });
}

module.exports = errorHandler;
