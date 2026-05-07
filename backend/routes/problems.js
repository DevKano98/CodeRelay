const express = require('express');
const db = require('../services/neon');

const router = express.Router();

// Get problems by level
router.get('/level/:level', async (req, res) => {
  try {
    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.status(404).json({ error: 'No active contest' });
    const problems = await db.getProblems(parseInt(req.params.level, 10), activeContest.id);
    res.json(problems);
  } catch (error) {
    console.error('Get Problems Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all problems
router.get('/', async (req, res) => {
  try {
    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.status(404).json({ error: 'No active contest' });
    const problems = await db.getProblems(null, activeContest.id);
    res.json(problems);
  } catch (error) {
    console.error('Get All Problems Error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
