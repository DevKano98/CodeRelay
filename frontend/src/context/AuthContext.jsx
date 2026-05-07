import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

// Custom hook
export const useAuth = () => {
  const context = React.useContext(AuthContext); // ✅ This requires React to be imported
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Provider component
export const AuthProvider = ({ children }) => {
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedTeam = localStorage.getItem('team');
    if (token && savedTeam) {
      try {
        setTeam(JSON.parse(savedTeam));
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('team');
      }
    }
    setLoading(false);
  }, []);

  const login = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('team', JSON.stringify(data.team));
    setTeam(data.team);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('team');
    setTeam(null);
  };

  return (
    <AuthContext.Provider value={{ team, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
