import { sendError } from '../utils/response.js';

/**
 * Global error-handling middleware.
 * Must be registered LAST in Express middleware chain.
 */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  console.error(`[ErrorHandler] ${err.stack || err.message}`);

  // Mongoose duplicate key (e.g. unique index violation)
  if (err.code === 11000) {
    return sendError(res, 'Duplicate resource conflict', 409);
  }

  // Mongoose cast errors (invalid ObjectId, type mismatch)
  if (err.name === 'CastError') {
    return sendError(res, `Invalid value for field: ${err.path}`, 400);
  }

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, 'Validation failed', 400, errors);
  }

  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Internal server error';

  return sendError(res, message, statusCode);
};

/**
 * 404 handler for unmatched routes.
 */
export const notFoundHandler = (req, res) => {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
};
