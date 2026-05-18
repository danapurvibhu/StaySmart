import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Host from './pages/Host';
import Payment from './pages/Payment';

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('staySmartUser')));

  const logout = () => {
    localStorage.removeItem('staySmartUser');
    setUser(null);
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!user ? <Login setUser={setUser} /> : <Navigate to="/" />} />
        <Route path="/signup" element={!user ? <Signup /> : <Navigate to="/" />} />
        <Route path="/" element={user ? <Home user={user} onLogout={logout} /> : <Navigate to="/login" />} />
        <Route path="/host" element={user ? <Host user={user} /> : <Navigate to="/login" />} />
        <Route path="/payment" element={user ? <Payment /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;