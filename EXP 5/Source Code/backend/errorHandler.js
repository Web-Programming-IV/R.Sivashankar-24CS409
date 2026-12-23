export function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  let status = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.name === "ValidationError") {
    status = 422;
    message = Object.values(err.errors).map((e) => e.message).join(". ");
  }

  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || "field";
    message = `A record with this ${field} already exists.`;
  }

  if (err.name === "CastError") {
    status = 400;
    message = `Invalid identifier format for ${err.path || "id"}.`;
  }

  if (process.env.NODE_ENV !== "test") {
    console.error(`[API Error] ${status} - ${message}`);
  }

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" ? { stack: err.stack } : {}),
  });
}
