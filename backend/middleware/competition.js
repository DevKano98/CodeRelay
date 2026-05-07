const competitionMiddleware = (req, res, next) => {
  // Skip time check in development mode
  if (process.env.NODE_ENV === 'development') {
    return next();
  }

  const now = new Date();
  const startTime = new Date(process.env.COMPETITION_START_TIME || '2024-01-15T09:00:00.000Z');
  const endTime = new Date(process.env.COMPETITION_END_TIME || '2024-01-15T17:00:00.000Z');

  // Check if competition is active
  if (now < startTime) {
    return res.status(403).json({ 
      error: 'Competition has not started yet',
      startTime: startTime.toISOString(),
      currentTime: now.toISOString()
    });
  }

  if (now > endTime) {
    return res.status(403).json({ 
      error: 'Competition has ended',
      endTime: endTime.toISOString(),
      currentTime: now.toISOString()
    });
  }

  next();
};

// Middleware to check if user is admin (bypasses competition time restrictions)
const adminBypass = (req, res, next) => {
  if (req.team && (req.team.team_name === 'admin' || req.team.teamName === 'admin')) {
    return next();
  }
  return competitionMiddleware(req, res, next);
};

module.exports = {
  competitionMiddleware,
  adminBypass
};
