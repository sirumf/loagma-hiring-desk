import multer from "multer";

export class HttpError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}`, errors: [] });

export function errorHandler(err, req, res, next) {
  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Please fix the following",
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id or value", errors: [] });
  if (err.code === 11000) {
    return res.status(409).json({ message: "A record with this value already exists", errors: [] });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === "LIMIT_FILE_SIZE" ? "Resume must be 5 MB or smaller" : err.message;
    return res.status(400).json({ message, errors: [] });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    message: status === 500 ? "Something went wrong on the server" : err.message,
    errors: err.errors || [],
  });
}
