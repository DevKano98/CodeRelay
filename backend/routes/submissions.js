const express = require('express');
const sphereEngine = require('../services/sphereEngine');
const db = require('../services/neon');
const submissionQueue = require('../services/submissionQueue');

const router = express.Router();

function getLanguageId(language) {
  const languageMap = {
    python: 71,
    cpp: 72,
    java: 62,
    javascript: 63,
    c: 50,
    php: 61,
    ruby: 64,
    go: 67,
    rust: 69,
    kotlin: 68
  };
  return languageMap[language] || 71;
}

router.post('/', async (req, res) => {
  try {
    const { problemId, code, language, answerText, answerChoice } = req.body;
    const teamId = req.team?.id;
    if (!teamId) return res.status(401).json({ msg: 'Unauthorized' });

    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.status(404).json({ error: 'No active contest' });

    const problem = await db.getProblemById(problemId);
    if (!problem) return res.status(404).json({ msg: 'Problem not found' });
    if (problem.contest_id !== activeContest.id) {
      return res.status(400).json({ error: 'Problem is not in active contest' });
    }

    const taskType = problem.task_type || 'coding';
    let allPassed = true;
    let failedTestCase = null;
    let totalTime = 0;

    if (taskType === 'coding') {
      const testCases = problem.test_cases || [{ input: '', expectedOutput: '', isHidden: false }];
      const runResult = await submissionQueue.run(async () => {
        for (let i = 0; i < testCases.length; i += 1) {
          const tc = testCases[i];
          const result = await sphereEngine.submitWithPolling({
            source: code || '',
            language: getLanguageId(language),
            input: tc.input || '',
            expectedOutput: tc.expectedOutput || ''
          });
          if (!result.success && result.status !== 'success') {
            return {
              allPassed: false,
              failedTestCase: {
                index: i + 1,
                status: result.status,
                output: result.stdout,
                expected: tc.expectedOutput
              },
              totalTime
            };
          }
          totalTime += result.time || 0;
        }
        return { allPassed: true, failedTestCase: null, totalTime };
      });
      allPassed = runResult.allPassed;
      failedTestCase = runResult.failedTestCase;
      totalTime = runResult.totalTime;
    } else if (taskType === 'mcq') {
      const options = problem.mcq_options || [];
      const correct = options.find((o) => o?.isCorrect)?.key;
      allPassed = Boolean(answerChoice && correct && answerChoice === correct);
    } else if (taskType === 'text') {
      const expected = (problem.expected_text_answer || '').trim().toLowerCase();
      const given = (answerText || '').trim().toLowerCase();
      allPassed = Boolean(expected && given && expected === given);
    } else {
      return res.status(400).json({ error: 'Unsupported task type' });
    }

    let progress = await db.getContestProgress(teamId, activeContest.id);
    if (!progress) progress = await db.createContestProgress(teamId, activeContest.id);

    if (allPassed && !((progress.completed_levels || []).includes(problem.level))) {
      await db.updateContestProgress(progress.id, {
        total_score: (progress.total_score || 0) + 100,
        completed_levels: [...(progress.completed_levels || []), problem.level],
        total_duration_ms: (progress.total_duration_ms || 0) + (totalTime * 1000)
      });
    }

    await db.createSubmission({
      contest_id: activeContest.id,
      team_id: teamId,
      problem_id: problemId,
      code: code || '',
      language: language || '',
      answer_text: answerText || null,
      answer_choice: answerChoice || null,
      status: allPassed ? 'AC' : 'WA',
      score: allPassed ? 100 : 0,
      time_taken: totalTime,
      submitted_at: new Date().toISOString()
    });

    res.json({
      success: allPassed,
      status: allPassed ? 'AC' : 'WA',
      score: allPassed ? 100 : 0,
      timeTaken: totalTime,
      failedTestCase
    });
  } catch (error) {
    console.error('Submission Error:', error);
    res.status(500).json({
      error: 'Submission failed',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/', async (req, res) => {
  try {
    const teamId = req.team?.id;
    if (!teamId) return res.status(401).json({ msg: 'Unauthorized' });
    const activeContest = await db.getActiveContest();
    if (!activeContest) return res.json([]);
    const submissions = await db.getSubmissionsByTeam(teamId, activeContest.id);
    res.json(submissions);
  } catch (error) {
    console.error('Get Submissions Error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
