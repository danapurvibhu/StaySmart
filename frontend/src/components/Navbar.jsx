import React from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 30px', background: 'white', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
      <Link to="/" style={{ color: '#ff385c', fontSize: '24px', fontWeight: 'bold', textDecoration: 'none' }}>StaySmart</Link>
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        <Link to="/host" style={{ textDecoration: 'none', color: '#555' }}>Become a Host</Link>
        <Link to="/login" style={{ textDecoration: 'none', padding: '8px 20px', background: '#ff385c', color: 'white', borderRadius: '20px' }}>Login</Link>
        <Link to="/signup" style={{ textDecoration: 'none', color: '#555' }}>Sign Up</Link>
      </div>
    </nav>
  );
};

export default Navbar;