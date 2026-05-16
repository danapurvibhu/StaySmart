import React, { useEffect, useState } from 'react';
import axios from 'axios';

const Home = ({ user, onLogout }) => {
  const [resorts, setResorts] = useState([]);

  useEffect(() => {
    axios.get('http://localhost:5000/api/listings')
      .then(res => setResorts(res.data))
      .catch(err => console.log(err));
  }, []);

  return (
    <div style={{ backgroundColor: '#f7f7f7', minHeight: '100vh' }}>
      <nav style={{ display: 'flex', justifyContent: 'space-between', padding: '15px 50px', background: 'white', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
        <h2 style={{ color: '#ff385c' }}>StaySmart</h2>
        <div>
          <span>Hi, <strong>{user?.name}</strong></span>
          <button onClick={onLogout} style={{ marginLeft: '20px', padding: '8px 15px', background: '#222', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Logout</button>
        </div>
      </nav>
      
      <div style={{ padding: '40px 50px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
        {resorts.map(r => (
          <div key={r.id} style={{ background: 'white', border: '1px solid #ddd', borderRadius: '15px', overflow: 'hidden' }}>
            <img src={r.image_url} style={{ width: '100%', height: '200px', objectFit: 'cover' }} alt={r.title} />
            <div style={{ padding: '15px' }}>
              <h3>{r.title}</h3>
              <p>₹{r.base_price} / night</p>
              <button style={{ width: '100%', padding: '10px', background: '#ff385c', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Negotiate</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
export default Home;