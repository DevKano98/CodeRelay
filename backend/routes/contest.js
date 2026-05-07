const express = require('express');
const db = require('../services/neon');

const router = express.Router();

// Get contest progress
router.get('/progress', async (req, res) => {
  try {
    const teamId = req.team?.id;
    const activeContest = await db.getActiveContest();
    if (!activeContest) {
      return res.status(404).json({ error: 'No active contest' });
    }

    // Admin special case
    if (teamId === 'admin' || req.team?.team_name === 'admin') {
      return res.json({
        contest_id: activeContest.id,
        team_id: 'admin',
        current_level: 1,
        total_score: 0,
        completed_levels: [],
        total_duration_ms: 0,
        team_name: 'admin'
      });
    }

    // Update progress if needed
    let progress = await db.getContestProgress(teamId, activeContest.id);
    if (!progress) {
      progress = await db.createContestProgress(teamId, activeContest.id);
    }

    res.json({
      contest_id: progress.contest_id,
      team_id: progress.team_id,
      current_level: Math.floor((progress.total_score || 0) / 100) + 1,
      total_score: progress.total_score || 0,
      completed_levels: progress.completed_levels || [],
      total_duration_ms: progress.total_duration_ms || 0
    });

  } catch (error) {
    console.error('Get Progress Error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/active', async (req, res) => {
  try {
    const activeContest = await db.getActiveContest();
    if (!activeContest) {
      return res.status(404).json({ error: 'No active contest' });
    }
    res.json(activeContest);
  } catch (error) {
    console.error('Get Active Contest Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.status(404).json({ error: 'No active contest' });
    const leaderboard = await db.getLeaderboard(activeContest.id);
    
    // Format for frontend
    const formatted = leaderboard.map((entry, index) => ({
      rank: index + 1,
      teamName: entry.teams?.team_name || 'Unknown',
      score: entry.total_score || 0,
      levelsCompleted: (entry.completed_levels || []).length,
      totalTime: formatTime(entry.total_duration_ms || 0)
    }));

    res.json(formatted);

  } catch (error) {
    console.error('Get Leaderboard Error:', error);
    res.status(500).json({ error: error.message });
  }
});

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

module.exports = router;
