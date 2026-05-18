import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

const Signup = () => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/signup', formData);
      alert("Account created!");
      navigate('/login');
    } catch (err) { alert("Signup failed"); }
  };

  return (
    <div style={{ backgroundColor: '#1a1a1a', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ background: 'white', padding: '40px', borderRadius: '15px', width: '350px' }}>
        <h2 style={{ textAlign: 'center', color: '#ff385c' }}>Sign Up</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input type="text" placeholder="Name" onChange={e => setFormData({...formData, name: e.target.value})} required style={{ padding: '10px' }} />
          <input type="email" placeholder="Email" onChange={e => setFormData({...formData, email: e.target.value})} required style={{ padding: '10px' }} />
          <input type="password" placeholder="Password" onChange={e => setFormData({...formData, password: e.target.value})} required style={{ padding: '10px' }} />
          <button type="submit" style={{ background: '#ff385c', color: 'white', border: 'none', padding: '12px', cursor: 'pointer', fontWeight: 'bold' }}>Register</button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '15px' }}><Link to="/login">Login here</Link></p>
      </div>
    </div>
  );
};
export default Signup;