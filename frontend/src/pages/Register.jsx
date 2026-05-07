import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

export default function Register() {
  const [teamName, setTeamName] = useState('');
  const [college, setCollege] = useState('');
  const [password, setPassword] = useState('');
  const [member1Name, setMember1Name] = useState('');
  const [member1Email, setMember1Email] = useState('');
  const [member2Name, setMember2Name] = useState('');
  const [member2Email, setMember2Email] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await authAPI.register({
        teamName,
        password,
        college,
        members: [
          { name: member1Name, email: member1Email },
          { name: member2Name, email: member2Email }
        ]
      });
      setMessage('Registered. Wait for admin approval.');
      setTimeout(() => navigate('/login'), 1000);
    } catch (err) {
      setMessage(err.response?.data?.msg || 'Registration failed');
    }
  };

  return (
    <div className="page">
      <h2>Register Team</h2>
      <form onSubmit={submit}>
        <input placeholder="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
        <input placeholder="College" value={college} onChange={(e) => setCollege(e.target.value)} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <input placeholder="Member 1 name" value={member1Name} onChange={(e) => setMember1Name(e.target.value)} />
        <input placeholder="Member 1 email" value={member1Email} onChange={(e) => setMember1Email(e.target.value)} />
        <input placeholder="Member 2 name" value={member2Name} onChange={(e) => setMember2Name(e.target.value)} />
        <input placeholder="Member 2 email" value={member2Email} onChange={(e) => setMember2Email(e.target.value)} />
        <button type="submit">Register</button>
      </form>
      {message && <p>{message}</p>}
      <p><Link to="/login">Back to login</Link></p>
    </div>
  );
}
