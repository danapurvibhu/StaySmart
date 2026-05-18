import { useNavigate, useLocation } from 'react-router-dom';

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { resort, finalPrice } = location.state || {};
  const total = Number(finalPrice || 0) + 150;

  if (!resort || !finalPrice) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>No booking selected</h2>
          <p>Please choose a stay before payment.</p>
          <button onClick={() => navigate('/')} className="primary-button">Back to stays</button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="payment-card">
        <h2>Confirm Your Booking</h2>
        <p>Finalizing your stay at <strong>{resort.title}</strong></p>
        
        <div className="price-box">
          <div>
            <span>Negotiated Rate:</span>
            <span><strong>₹{Number(finalPrice).toLocaleString('en-IN')}</strong></span>
          </div>
          <div>
            <span>Service Fee:</span>
            <span>₹150</span>
          </div>
          <hr />
          <div className="price-box__total">
            <span>Total:</span>
            <span>₹{total.toLocaleString('en-IN')}</span>
          </div>
        </div>

        <button 
          onClick={() => {
            alert("Payment Successful! Your NIE demo is complete.");
            navigate('/');
          }}
          className="success-button"
        >
          Pay with Card / UPI
        </button>
        
        <button 
          onClick={() => navigate('/')}
          className="link-button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default Payment;
