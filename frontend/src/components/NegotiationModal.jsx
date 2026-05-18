import React from 'react';

const NegotiationModal = ({ item, offer, setOffer, onConfirm, onClose }) => {
  return (
    <div style={{ position: 'fixed', top: '0', left: '0', width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: '1000' }}>
      <div style={{ background: 'white', padding: '30px', borderRadius: '15px', width: '300px' }}>
        <h3>Negotiate for {item.title}</h3>
        <p>Base Price: ₹{item.base_price}</p>
        <input 
          type="number" 
          value={offer} 
          onChange={(e) => setOffer(e.target.value)} 
          placeholder="Enter your offer"
          style={{ width: '90%', padding: '10px', marginBottom: '20px' }}
        />
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={onConfirm} style={{ background: '#ff385c', color: 'white', border: 'none', padding: '10px', flex: '1', borderRadius: '5px' }}>Send Offer</button>
          <button onClick={onClose} style={{ background: '#555', color: 'white', border: 'none', padding: '10px', flex: '1', borderRadius: '5px' }}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default NegotiationModal;