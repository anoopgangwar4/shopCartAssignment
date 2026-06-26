import { ZodError } from 'zod';
import { sendError } from '../utils/response.js';

/**
 * Middleware factory for Zod schema validation.
 * @param {ZodSchema} schema - Zod schema to validate against
 * @param {'body'|'params'|'query'} source - Request property to validate
 */
export const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      // Replace source with coerced/trimmed values from Zod
      req[source] = parsed;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        return sendError(res, 'Validation failed', 400, errors);
      }
      next(error);
    }
  };
};
