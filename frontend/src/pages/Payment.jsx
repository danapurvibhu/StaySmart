import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { resort, finalPrice } = location.state || {};

  return (
    <div style={{ backgroundColor: '#f7f7f7', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', fontFamily: 'sans-serif' }}>
      <div style={{ background: 'white', padding: '40px', borderRadius: '20px', width: '450px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', textAlign: 'center' }}>
        <h2 style={{ color: '#ff385c', marginBottom: '10px' }}>Confirm Your Booking</h2>
        <p style={{ color: '#717171' }}>Finalizing your stay at <strong>{resort?.title}</strong></p>
        
        <div style={{ margin: '30px 0', padding: '20px', background: '#fff5f6', borderRadius: '12px', border: '1px solid #ffb3c1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span>Negotiated Rate:</span>
            <span style={{ fontWeight: 'bold' }}>₹{finalPrice}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span>Service Fee:</span>
            <span>₹150</span>
          </div>
          <hr />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.2rem', color: '#222' }}>
            <span>Total:</span>
            <span>₹{Number(finalPrice) + 150}</span>
          </div>
        </div>

        <button 
          onClick={() => {
            alert("Payment Successful! Your NIE demo is complete.");
            navigate('/');
          }}
          style={{ width: '100%', padding: '15px', background: '#28a745', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}
        >
          Pay with Card / UPI
        </button>
        
        <button 
          onClick={() => navigate('/')}
          style={{ marginTop: '15px', background: 'none', border: 'none', color: '#717171', cursor: 'pointer', textDecoration: 'underline' }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default Payment;