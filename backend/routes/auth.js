const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../services/neon');

const router = express.Router();
const SALT_ROUNDS = 10;

// Admin login - bypass regular auth flow
const adminLogin = async (req, res) => {
  const { teamName, password } = req.body;

  // Check admin credentials
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  
  if (teamName === 'admin' && password === adminPassword) {
    const payload = {
      id: 'admin',
      team_name: 'admin',
      role: 'admin'
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '24h'
    });

    return res.json({
      token,
      team: { team_name: 'admin', role: 'admin', status: 'approved' }
    });
  }

  return res.status(401).json({ msg: 'Invalid credentials' });
};

// Team registration
router.post('/register', async (req, res) => {
  try {
    const { teamName, members, password, college } = req.body;

    // Validate
    if (!teamName || !password || members.length < 2) {
      return res.status(400).json({ msg: 'Invalid input' });
    }

    // Check duplicate
    const existing = await db.getTeamByName(teamName);
    if (existing) {
      return res.status(400).json({ msg: 'Team name already taken' });
    }

    // Create team record
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    
    await db.createTeam({
      team_name: teamName,
      members,
      password: hashedPassword,
      college,
      status: 'pending'
    });

    res.status(201).json({ 
      msg: 'Registration successful! Awaiting admin approval.' 
    });

  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { teamName, email, password } = req.body;
    const loginId = (teamName || email || '').trim();

    // Admin login
    if (loginId === 'admin' || loginId === 'admin@admin.com') {
      req.body.teamName = 'admin';
      return adminLogin(req, res);
    }

    if (!teamName || !password) {
      return res.status(400).json({ msg: 'teamName and password are required' });
    }

    // Team-based login
    const team = await db.getTeamByName(teamName);

    if (!team) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }

    const passwordMatch = await bcrypt.compare(password, team.password || '');
    if (!passwordMatch) {
      return res.status(401).json({ msg: 'Invalid credentials' });
    }

    if (team.status === 'pending') {
      return res.status(403).json({ msg: 'Pending approval from admin' });
    }

    if (team.status === 'rejected') {
      return res.status(403).json({ msg: 'Registration rejected' });
    }

    // Create JWT token
    const payload = {
      id: team.id,
      team_name: team.team_name
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '24h'
    });

    res.json({
      token,
      team: {
        id: team.id,
        teamName: team.team_name,
        team_name: team.team_name,
        members: team.members,
        status: team.status
      }
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
