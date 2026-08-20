import rateLimit from "express-rate-limit";
import { ApiError } from "../utils/api-error.js";

const handler = (req, res, next) => {
  next(new ApiError(429, "Too many requests, please try again later"));
};

// Login / token refresh: protects against credential stuffing and brute force.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});

// Registration, password reset and verification email flows: these send email
// and mutate credentials, so they get a tighter budget.
export const sensitiveLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler,
});
