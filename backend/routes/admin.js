const express = require('express');
const db = require('../services/neon');

const router = express.Router();

// Admin middleware - simple check
const adminOnly = (req, res, next) => {
  const team = req.team;
  if (team && (team.team_name === 'admin' || team.teamName === 'admin' || team.role === 'admin')) {
    return next();
  }
  res.status(403).json({ msg: 'Admin access required' });
};

router.use(adminOnly);

// Get pending teams
router.get('/pending-teams', async (req, res) => {
  try {
    const pendingTeams = await db.getPendingTeams();
    res.json(pendingTeams);
  } catch (error) {
    console.error('Get Pending Teams Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Approve team
router.post('/approve/:id', async (req, res) => {
  try {
    const team = await db.updateTeamStatus(req.params.id, 'approved');
    res.json(team);
  } catch (error) {
    console.error('Approve Team Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Reject team
router.post('/reject/:id', async (req, res) => {
  try {
    const team = await db.updateTeamStatus(req.params.id, 'rejected');
    res.json(team);
  } catch (error) {
    console.error('Reject Team Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add problem (admin only)
router.post('/problems', async (req, res) => {
  try {
    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.status(400).json({ error: 'Activate a contest before adding problems' });
    const { title, description, level, taskType, language, testCases, mcqOptions, expectedTextAnswer, timeLimit } = req.body;

    const problem = await db.createProblem({
      contest_id: activeContest.id,
      title,
      description,
      task_type: taskType || 'coding',
      level: parseInt(level),
      language: language || ['python', 'cpp', 'java', 'javascript', 'c'],
      mcq_options: mcqOptions || [],
      expected_text_answer: expectedTextAnswer || null,
      test_cases: testCases || [],
      time_limit: timeLimit || 2000
    });

    res.status(201).json(problem);
  } catch (error) {
    console.error('Add Problem Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get problems (admin)
router.get('/problems', async (req, res) => {
  try {
    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.json([]);
    const problems = await db.getProblems(null, activeContest.id);
    res.json(problems);
  } catch (error) {
    console.error('Get Problems Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete problem (admin)
router.delete('/problems/:id', async (req, res) => {
  try {
    await db.deleteProblem(req.params.id);
    res.json({ msg: 'Problem deleted successfully' });
  } catch (error) {
    console.error('Delete Problem Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get admin stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await db.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Get Stats Error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/contests', async (req, res) => {
  try {
    const contests = await db.getContests();
    res.json(contests);
  } catch (error) {
    console.error('Get Contests Error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/contests', async (req, res) => {
  try {
    const { name, slug, competitionType, scoringMode, startsAt, endsAt, config } = req.body;
    if (!name || !slug) return res.status(400).json({ error: 'name and slug are required' });
    const contest = await db.createContest({
      name,
      slug,
      competition_type: competitionType || 'coding',
      scoring_mode: scoringMode || 'icpc',
      starts_at: startsAt || null,
      ends_at: endsAt || null,
      config: config || {},
      status: 'draft'
    });
    res.status(201).json(contest);
  } catch (error) {
    console.error('Create Contest Error:', error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/contests/:id/activate', async (req, res) => {
  try {
    const contest = await db.activateContest(req.params.id);
    if (!contest) return res.status(404).json({ error: 'Contest not found' });
    res.json(contest);
  } catch (error) {
    console.error('Activate Contest Error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
