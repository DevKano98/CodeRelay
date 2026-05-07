const rateLimit = require('express-rate-limit');

// Submission rate limiting
const submissionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: parseInt(process.env.MAX_SUBMISSIONS_PER_MINUTE) || 10,
  message: {
    error: 'Too many submissions. Please wait before submitting again.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Authentication rate limiting
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: parseInt(process.env.MAX_AUTH_ATTEMPTS_PER_HOUR) || 10,
  message: {
    error: 'Too many authentication attempts. Please try again later.',
    retryAfter: 3600
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Registration rate limiting
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: parseInt(process.env.MAX_REGISTRATIONS_PER_HOUR) || 5,
  message: {
    error: 'Too many registration attempts. Please try again later.',
    retryAfter: 3600
  },
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  submissionLimiter,
  authLimiter,
  registrationLimiter
};
