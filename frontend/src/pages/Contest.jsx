import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { contestAPI, problemsAPI, submissionsAPI } from '../services/api';

function defaultCode(lang) {
  if (lang === 'cpp') return '#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  return 0;\n}';
  if (lang === 'java') return 'public class Main {\n  public static void main(String[] args) {\n  }\n}';
  return 'def solve():\n    pass\n\nif __name__ == "__main__":\n    solve()';
}

export default function Contest() {
  const { team, logout } = useAuth();
  const [progress, setProgress] = useState(null);
  const [problem, setProblem] = useState(null);
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState(defaultCode('python'));
  const [answerChoice, setAnswerChoice] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [status, setStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setStatus('');
    const progressRes = await contestAPI.getProgress();
    setProgress(progressRes.data);
    const level = progressRes.data.current_level;
    const problemsRes = await problemsAPI.getByLevel(level);
    const p = problemsRes.data?.[0] || null;
    setProblem(p);
    if (p?.task_type === 'coding') {
      const lang = p?.language?.[0] || 'python';
      setLanguage(lang);
      setCode(defaultCode(lang));
    }
  };

  useEffect(() => {
    load().catch(() => setStatus('Failed to load contest'));
  }, []);

  const submit = async () => {
    if (!problem) return;
    setSubmitting(true);
    setStatus('');
    try {
      const res = await submissionsAPI.submit({
        problemId: problem.id,
        code,
        language,
        answerChoice,
        answerText
      });
      setStatus(res.data.success ? 'Accepted' : 'Wrong answer');
      if (res.data.success) await load();
    } catch (e) {
      setStatus(e.response?.data?.error || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (!progress) return <div className="page">Loading...</div>;
  if (!problem) return <div className="page">No problem found for current level.</div>;

  return (
    <div className="page">
      <div className="row">
        <h2>Contest</h2>
        <button onClick={logout}>Logout</button>
      </div>
      <p>Team: {team?.teamName}</p>
      <p>Level: {progress.current_level} | Score: {progress.total_score}</p>
      <hr />
      <h3>{problem.title}</h3>
      <p>{problem.description}</p>
      {problem.task_type === 'coding' && (
        <>
          <label>Language</label>
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            {(problem.language || ['python']).map((lang) => <option key={lang} value={lang}>{lang}</option>)}
          </select>
          <label>Code</label>
          <textarea rows={16} value={code} onChange={(e) => setCode(e.target.value)} />
        </>
      )}
      {problem.task_type === 'mcq' && (
        <>
          <label>Choose answer</label>
          <select value={answerChoice} onChange={(e) => setAnswerChoice(e.target.value)}>
            <option value="">Select</option>
            {(problem.mcq_options || []).map((op) => (
              <option key={op.key} value={op.key}>{op.key}. {op.text}</option>
            ))}
          </select>
        </>
      )}
      {problem.task_type === 'text' && (
        <>
          <label>Your answer</label>
          <textarea rows={5} value={answerText} onChange={(e) => setAnswerText(e.target.value)} />
        </>
      )}
      <div className="row">
        <button onClick={submit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
      </div>
      {status && <p>{status}</p>}
    </div>
  );
}
