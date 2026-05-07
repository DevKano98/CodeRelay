const jwt = require('jsonwebtoken');
const db = require('../services/neon');

const protect = async (req, res, next) => {
  let token = req.headers.authorization?.split(' ')[1];

  if (!token) return res.status(401).json({ msg: 'No token, access denied' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Handle admin user
    if (decoded.id === 'admin') {
      req.team = { id: 'admin', team_name: 'admin', role: 'admin' };
    } else {
      const team = await db.getTeamById(decoded.id);
      if (!team) {
        return res.status(401).json({ msg: 'Team not found' });
      }
      req.team = {
        id: team.id,
        team_name: team.team_name,
        status: team.status
      };
    }
    
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token invalid' });
  }
};

module.exports = { protect };
