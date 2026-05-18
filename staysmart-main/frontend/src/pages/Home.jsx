import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import NegotiationModal from '../components/NegotiationModal';
import RoomCard from '../components/Roomcard';

const Home = ({ user, onLogout }) => {
  const [resorts, setResorts] = useState([]);
  const [selectedResort, setSelectedResort] = useState(null);
  const [offer, setOffer] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    axios.get(`${apiUrl}/api/listings`)
      .then(res => setResorts(res.data))
      .catch(() => setError('Could not load listings. Please check that the backend is running.'));
  }, [apiUrl]);

  const openNegotiation = (resort) => {
    setSelectedResort(resort);
    setOffer(Math.max(1, Math.round(Number(resort.base_price) * 0.9)));
  };

  const confirmNegotiation = async () => {
    const finalPrice = Number(offer);
    if (!selectedResort || !finalPrice || finalPrice <= 0) {
      alert('Please enter a valid offer.');
      return;
    }

    try {
      await axios.post(`${apiUrl}/api/negotiations`, {
        listingId: selectedResort.id,
        guestId: user.id,
        offeredPrice: finalPrice
      });
    } catch {
      // The payment preview can continue even if the database is not available.
    }

    navigate('/payment', { state: { resort: selectedResort, finalPrice } });
  };

  return (
    <div className="app-shell">
      <nav className="topbar">
        <h2>StaySmart</h2>
        <div className="topbar__actions">
          <span>Hi, <strong>{user?.name}</strong></span>
          <button onClick={onLogout} className="secondary-button">Logout</button>
        </div>
      </nav>

      <main className="page-content">
        <section className="headline">
          <p>Smart stays, better rates</p>
          <h1>Find a stay and make an offer.</h1>
        </section>

        {error && <p className="notice">{error}</p>}

        <div className="room-grid">
          {resorts.map((resort) => (
            <RoomCard key={resort.id} item={resort} onNegotiate={openNegotiation} />
          ))}
        </div>
      </main>

      {selectedResort && (
        <NegotiationModal
          item={selectedResort}
          offer={offer}
          setOffer={setOffer}
          onConfirm={confirmNegotiation}
          onClose={() => setSelectedResort(null)}
        />
      )}
    </div>
  );
};
export default Home;
