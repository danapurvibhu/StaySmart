const RoomCard = ({ item, onNegotiate }) => {
  return (
    <div className="room-card">
      <img src={item.image_url || 'https://via.placeholder.com/300'} alt={item.title} />
      <div className="room-card__body">
        <p className="room-card__location">{item.location}</p>
        <h3>{item.title}</h3>
        <p className="room-card__description">{item.description}</p>
        <p className="room-card__price"><b>₹{Number(item.base_price).toLocaleString('en-IN')}</b> / night</p>
      </div>
      <button 
        onClick={() => onNegotiate(item)}
        className="primary-button"
      >
        Negotiate
      </button>
    </div>
  );
};

export default RoomCard;
