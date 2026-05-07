import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [teamName, setTeamName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await authAPI.login({ teamName, password });
      login(res.data);
      if (res.data.team.team_name === 'admin' || res.data.team.teamName === 'admin') navigate('/admin');
      else navigate('/contest');
    } catch (err) {
      setError(err.response?.data?.msg || 'Login failed');
    }
  };

  return (
    <div className="page">
      <h2>CodeRelay Login</h2>
      <form onSubmit={submit}>
        <input placeholder="Team name or admin" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Login</button>
      </form>
      {error && <p>{error}</p>}
      <p><Link to="/register">Register new team</Link></p>
    </div>
  );
}
