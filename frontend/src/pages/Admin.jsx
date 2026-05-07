import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';

const emptyContest = {
  name: '',
  slug: '',
  competitionType: 'coding',
  scoringMode: 'icpc'
};

const emptyProblem = {
  title: '',
  description: '',
  level: 1,
  taskType: 'coding',
  language: ['python'],
  testCases: [{ input: '', expectedOutput: '' }],
  mcqOptions: [{ key: 'A', text: '', isCorrect: false }],
  expectedTextAnswer: '',
  timeLimit: 2000
};

export default function Admin() {
  const { team, logout } = useAuth();
  const [contests, setContests] = useState([]);
  const [pendingTeams, setPendingTeams] = useState([]);
  const [problems, setProblems] = useState([]);
  const [contestForm, setContestForm] = useState(emptyContest);
  const [problemForm, setProblemForm] = useState(emptyProblem);
  const [message, setMessage] = useState('');

  const load = async () => {
    const [c, t, p] = await Promise.all([
      adminAPI.getContests(),
      adminAPI.getPendingTeams(),
      adminAPI.getProblems()
    ]);
    setContests(c.data || []);
    setPendingTeams(t.data || []);
    setProblems(p.data || []);
  };

  useEffect(() => {
    load().catch(() => setMessage('Failed to load admin data'));
  }, []);

  if (team?.team_name !== 'admin' && team?.teamName !== 'admin') {
    return <div className="page">Admin access required.</div>;
  }

  const createContest = async () => {
    await adminAPI.createContest(contestForm);
    setContestForm(emptyContest);
    setMessage('Contest created');
    await load();
  };

  const activateContest = async (id) => {
    await adminAPI.activateContest(id);
    setMessage('Contest activated');
    await load();
  };

  const addProblem = async () => {
    await adminAPI.addProblem(problemForm);
    setProblemForm(emptyProblem);
    setMessage('Problem added');
    await load();
  };

  return (
    <div className="page">
      <div className="row">
        <h2>Admin Panel</h2>
        <button onClick={logout}>Logout</button>
      </div>
      {message && <p>{message}</p>}

      <h3>Create Contest</h3>
      <input placeholder="Name" value={contestForm.name} onChange={(e) => setContestForm({ ...contestForm, name: e.target.value })} />
      <input placeholder="Slug" value={contestForm.slug} onChange={(e) => setContestForm({ ...contestForm, slug: e.target.value })} />
      <select value={contestForm.competitionType} onChange={(e) => setContestForm({ ...contestForm, competitionType: e.target.value })}>
        <option value="coding">coding</option>
        <option value="quiz">quiz</option>
        <option value="assignment">assignment</option>
        <option value="hybrid">hybrid</option>
      </select>
      <select value={contestForm.scoringMode} onChange={(e) => setContestForm({ ...contestForm, scoringMode: e.target.value })}>
        <option value="icpc">icpc</option>
        <option value="leetcode">leetcode</option>
        <option value="custom">custom</option>
      </select>
      <button onClick={createContest}>Create Contest</button>

      <h3>Contests</h3>
      <ul>
        {contests.map((c) => (
          <li key={c.id}>
            {c.name} ({c.status}) <button onClick={() => activateContest(c.id)}>Activate</button>
          </li>
        ))}
      </ul>

      <h3>Pending Teams</h3>
      <ul>
        {pendingTeams.map((t) => (
          <li key={t.id}>
            {t.team_name} ({t.college || 'N/A'})
            <button onClick={() => adminAPI.approveTeam(t.id).then(load)}>Approve</button>
            <button onClick={() => adminAPI.rejectTeam(t.id).then(load)}>Reject</button>
          </li>
        ))}
      </ul>

      <h3>Add Problem to Active Contest</h3>
      <input placeholder="Title" value={problemForm.title} onChange={(e) => setProblemForm({ ...problemForm, title: e.target.value })} />
      <textarea placeholder="Description" rows={4} value={problemForm.description} onChange={(e) => setProblemForm({ ...problemForm, description: e.target.value })} />
      <input type="number" min={1} value={problemForm.level} onChange={(e) => setProblemForm({ ...problemForm, level: parseInt(e.target.value, 10) })} />
      <select value={problemForm.taskType} onChange={(e) => setProblemForm({ ...problemForm, taskType: e.target.value })}>
        <option value="coding">coding</option>
        <option value="mcq">mcq</option>
        <option value="text">text</option>
      </select>
      {problemForm.taskType === 'coding' && (
        <>
          <textarea
            rows={3}
            placeholder="Test input"
            value={problemForm.testCases[0].input}
            onChange={(e) => setProblemForm({ ...problemForm, testCases: [{ ...problemForm.testCases[0], input: e.target.value }] })}
          />
          <textarea
            rows={3}
            placeholder="Expected output"
            value={problemForm.testCases[0].expectedOutput}
            onChange={(e) => setProblemForm({ ...problemForm, testCases: [{ ...problemForm.testCases[0], expectedOutput: e.target.value }] })}
          />
        </>
      )}
      {problemForm.taskType === 'mcq' && (
        <textarea
          rows={4}
          placeholder='JSON like [{"key":"A","text":"Option A","isCorrect":true}]'
          value={JSON.stringify(problemForm.mcqOptions)}
          onChange={(e) => {
            try {
              setProblemForm({ ...problemForm, mcqOptions: JSON.parse(e.target.value) });
            } catch {
              setMessage('Invalid MCQ JSON');
            }
          }}
        />
      )}
      {problemForm.taskType === 'text' && (
        <input
          placeholder="Expected exact answer"
          value={problemForm.expectedTextAnswer}
          onChange={(e) => setProblemForm({ ...problemForm, expectedTextAnswer: e.target.value })}
        />
      )}
      <button onClick={addProblem}>Add Problem</button>

      <h3>Problems in Active Contest</h3>
      <ul>
        {problems.map((p) => (
          <li key={p.id}>
            L{p.level} - {p.title} ({p.task_type})
            <button onClick={() => adminAPI.deleteProblem(p.id).then(load)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
