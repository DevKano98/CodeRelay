require('dotenv').config({ path: './backend/.env' });
const db = require('./backend/services/neon');

async function setupCompetition() {
  const contests = await db.getContests();
  let active = contests.find((c) => c.status === 'active');

  if (!active) {
    const created = await db.createContest({
      name: 'College Coding Contest',
      slug: 'college-coding-contest',
      competition_type: 'coding',
      scoring_mode: 'icpc',
      config: {},
      status: 'draft'
    });
    active = await db.activateContest(created.id);
    console.log(`Created and activated contest: ${active.name}`);
  } else {
    console.log(`Active contest already exists: ${active.name}`);
  }

  const problems = await db.getProblems(null, active.id);
  if (problems.length === 0) {
    await db.createProblem({
      contest_id: active.id,
      title: 'Sum Two Numbers',
      description: 'Read two integers and print their sum.',
      task_type: 'coding',
      level: 1,
      language: ['python', 'cpp', 'java'],
      test_cases: [
        { input: '2 3', expectedOutput: '5' },
        { input: '10 15', expectedOutput: '25' }
      ],
      time_limit: 2000
    });
    console.log('Seed problem created');
  } else {
    console.log('Problems already exist in active contest');
  }

  console.log('Setup complete');
  process.exit(0);
}

setupCompetition().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
