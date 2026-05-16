import React from 'react';

const RoomCard = ({ item, onNegotiate }) => {
  return (
    <div className="room-card" style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '10px', width: '250px' }}>
      <img src={item.image_url || 'https://via.placeholder.com/300'} alt={item.title} style={{ width: '100%', borderRadius: '8px' }} />
      <h3>{item.title}</h3>
      <p>{item.location}</p>
      <p><b>₹{item.base_price}</b> / night</p>
      <button 
        onClick={() => onNegotiate(item)}
        style={{ background: '#ff385c', color: 'white', border: 'none', padding: '10px', width: '100%', borderRadius: '5px', cursor: 'pointer' }}
      >
        Negotiate
      </button>
    </div>
  );
};

export default RoomCard;