import { sendError } from '../utils/response.js';

/**
 * Extracts X-User-Id header and attaches userId to req.
 * Every cart operation requires a valid user identity.
 */
export const requireUserId = (req, res, next) => {
  const userId = req.headers['x-user-id'];

  if (!userId || typeof userId !== 'string' || userId.trim() === '') {
    return sendError(res, 'Missing required header: X-User-Id', 400);
  }

  req.userId = userId.trim();
  next();
};
