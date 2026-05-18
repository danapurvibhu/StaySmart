const NegotiationModal = ({ item, offer, setOffer, onConfirm, onClose }) => {
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>Negotiate for {item.title}</h3>
        <p>Base Price: ₹{Number(item.base_price).toLocaleString('en-IN')}</p>
        <input 
          type="number" 
          value={offer} 
          onChange={(e) => setOffer(e.target.value)} 
          placeholder="Enter your offer"
          min="1"
        />
        <div className="modal-actions">
          <button onClick={onConfirm} className="primary-button">Send Offer</button>
          <button onClick={onClose} className="secondary-button">Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default NegotiationModal;
