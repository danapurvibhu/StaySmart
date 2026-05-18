import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

const Login = ({ setUser }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/login', { email, password });
      localStorage.setItem('staySmartUser', JSON.stringify(res.data.user));
      setUser(res.data.user);
      navigate('/');
    } catch (err) { alert("Invalid credentials"); }
  };

  return (
    <div style={{ backgroundColor: '#1a1a1a', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ background: 'white', padding: '40px', borderRadius: '15px', width: '350px' }}>
        <h2 style={{ textAlign: 'center', color: '#ff385c' }}>Login</h2>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input type="email" placeholder="Email" onChange={e => setEmail(e.target.value)} required style={{ padding: '10px' }} />
          <input type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} required style={{ padding: '10px' }} />
          <button type="submit" style={{ background: '#ff385c', color: 'white', border: 'none', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Login</button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '15px' }}><Link to="/signup">New? Signup</Link></p>
      </div>
    </div>
  );
};
export default Login;