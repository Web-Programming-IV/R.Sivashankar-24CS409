export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  console.error("API Error:", err);

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(". ") });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({ message: `A record with this ${field} already exists.` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier format." });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    message: err.message || "Internal server error",
  });
}
