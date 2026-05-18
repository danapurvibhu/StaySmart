/* eslint-disable react-hooks/exhaustive-deps, react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react';
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

const emptyFilters = {
  city: '',
  checkIn: '',
  checkOut: '',
  minPrice: '',
  maxPrice: '',
  rating: '',
  guests: '1'
};

const emptyProperty = {
  title: '',
  description: '',
  city: '',
  address: '',
  contactInfo: '',
  ownershipProofUrl: '',
  basePrice: '',
  maxGuests: '2',
  amenities: '',
  images: '',
  availableFrom: '',
  availableTo: ''
};

function formatCurrency(value) {
  return `INR ${Number(value || 0).toLocaleString('en-IN')}`;
}

function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  return Math.max(0, Math.ceil((new Date(checkOut) - new Date(checkIn)) / 86400000));
}

function priceBreakdown(pricePerNight, nights) {
  const subtotal = Number(pricePerNight || 0) * Number(nights || 0);
  const serviceFee = Math.round(subtotal * 0.1 * 100) / 100;
  const taxes = Math.round((subtotal + serviceFee) * 0.12 * 100) / 100;
  return { subtotal, serviceFee, taxes, total: subtotal + serviceFee + taxes };
}

function toPaymentPayload(booking) {
  if (!booking) return null;
  return {
    id: booking.id,
    listingTitle: booking.listingTitle || booking.title || booking.listing_title,
    checkIn: booking.checkIn || booking.check_in?.slice(0, 10),
    checkOut: booking.checkOut || booking.check_out?.slice(0, 10),
    guests: booking.guests,
    nights: booking.nights,
    subtotal: booking.subtotal,
    serviceFee: booking.serviceFee ?? booking.service_fee,
    taxes: booking.taxes,
    totalPrice: booking.totalPrice ?? booking.total_price
  };
}

function isUpcomingBooking(booking) {
  const status = booking?.status;
  if (['cancelled', 'rejected', 'refunded', 'completed'].includes(status)) return false;
  const checkOut = booking?.check_out || booking?.checkOut;
  if (!checkOut) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(checkOut) >= today;
}

function bookingStatusLabel(status) {
  const labels = {
    pending: 'Waiting for host approval',
    approved: 'Payment required',
    payment_pending: 'Payment required',
    confirmed: 'Confirmed',
    refund_requested: 'Refund requested',
    completed: 'Completed',
    cancelled: 'Cancelled',
    rejected: 'Rejected',
    refunded: 'Refunded'
  };
  return labels[status] || status;
}

function getDismissedPaymentIds(userId) {
  try {
    return JSON.parse(localStorage.getItem(`staySmartDismissedPayments:${userId}`)) || [];
  } catch {
    return [];
  }
}

function dismissPaymentId(userId, bookingId) {
  const key = `staySmartDismissedPayments:${userId}`;
  const next = Array.from(new Set([...getDismissedPaymentIds(userId), Number(bookingId)]));
  localStorage.setItem(key, JSON.stringify(next));
}

function nextCalendarDays(count = 35) {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

function includesBookedDate(bookedDates, checkIn, checkOut) {
  if (!checkIn || !checkOut) return false;
  const booked = new Set(bookedDates || []);
  for (let current = new Date(checkIn); current < new Date(checkOut); current.setDate(current.getDate() + 1)) {
    if (booked.has(current.toISOString().slice(0, 10))) return true;
  }
  return false;
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('staySmartUser'));
    } catch {
      localStorage.removeItem('staySmartUser');
      return null;
    }
  });
  const [view, setView] = useState(user?.role === 'host' ? 'host' : 'stays');
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('staySmartTheme') || user?.theme_preference || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('staySmartTheme', theme);
  }, [theme]);

  const saveUser = (nextUser) => {
    localStorage.setItem('staySmartUser', JSON.stringify(nextUser));
    setUser(nextUser);
    if (nextUser.theme_preference) setTheme(nextUser.theme_preference);
    setView(nextUser.role === 'host' ? 'host' : 'stays');
  };

  const logout = () => {
    localStorage.removeItem('staySmartUser');
    setUser(null);
    setView('login');
  };

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  };

  if (!user) {
    return (
      <>
        <AuthScreen onLogin={saveUser} initialMode={view === 'signup' ? 'signup' : 'login'} />
        {toast && <div className="toast">{toast}</div>}
      </>
    );
  }

  return (
    <div className="app-shell">
      <Navbar user={user} view={view} setView={setView} logout={logout} notify={notify} />
      {view === 'stays' && <CustomerDashboard user={user} notify={notify} />}
      {view === 'host' && <HostDashboard user={user} notify={notify} />}
      {view === 'negotiations' && <NegotiationCenter user={user} notify={notify} />}
      {view === 'profile' && <ProfilePage user={user} theme={theme} setTheme={setTheme} notify={notify} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Navbar({ user, view, setView, logout, notify }) {
  const host = user.role === 'host';
  return (
    <header className="topbar">
      <button className="brand" onClick={() => setView(host ? 'host' : 'stays')}>StaySmart</button>
      <nav>
        {!host && <button className={view === 'stays' ? 'active' : ''} onClick={() => setView('stays')}>Explore</button>}
        {host && <button className={view === 'host' ? 'active' : ''} onClick={() => setView('host')}>Host Dashboard</button>}
        <button className={view === 'negotiations' ? 'active' : ''} onClick={() => setView('negotiations')}>Negotiations</button>
        <button className={view === 'profile' ? 'active' : ''} onClick={() => setView('profile')}>Profile</button>
      </nav>
      <div className="user-pill">
        <span>{user.name}</span>
        <NotificationBell user={user} notify={notify} />
        <button onClick={logout}>Logout</button>
      </div>
    </header>
  );
}

function NotificationBell({ user, notify }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);

  const load = async () => {
    try {
      const { data } = await api.get('/notifications', { params: { userId: user.id } });
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    load();
  }, [user.id]);

  const unread = items.filter((item) => !item.read_at).length;
  const markRead = async (item) => {
    await api.patch(`/notifications/${item.id}/read`, { userId: user.id });
    notify('Notification marked read');
    load();
  };

  return (
    <div className="notification-wrap">
      <button className="icon-button" type="button" aria-label="Notifications" onClick={() => setOpen(!open)}>
        <span>Bell</span>
        {unread > 0 && <b>{unread}</b>}
      </button>
      {open && (
        <div className="notification-menu">
          <h3>Notifications</h3>
          {items.map((item) => (
            <button key={item.id} className={item.read_at ? 'notification-item' : 'notification-item unread'} onClick={() => markRead(item)}>
              <strong>{item.title}</strong>
              <span>{item.body}</span>
              <small>{new Date(item.created_at).toLocaleString()}</small>
            </button>
          ))}
          {!items.length && <p className="muted">No notifications yet.</p>}
        </div>
      )}
    </div>
  );
}

function AuthScreen({ onLogin, initialMode }) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (mode === 'signup') {
        const { data } = await api.post('/signup', form);
        onLogin(data.user);
      } else {
        const { data } = await api.post('/login', { email: form.email, password: form.password });
        onLogin(data.user);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div>
          <p className="eyebrow">Travel stays made flexible</p>
          <h1>{mode === 'signup' ? 'Create your StaySmart account' : 'Welcome back to StaySmart'}</h1>
        </div>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <>
              <input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <div className="segmented">
                <button type="button" className={form.role === 'customer' ? 'selected' : ''} onClick={() => setForm({ ...form, role: 'customer' })}>Customer</button>
                <button type="button" className={form.role === 'host' ? 'selected' : ''} onClick={() => setForm({ ...form, role: 'host' })}>Host</button>
              </div>
            </>
          )}
          <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          {error && <p className="error">{error}</p>}
          <button className="primary-button" disabled={loading}>{loading ? 'Please wait...' : mode === 'signup' ? 'Create account' : 'Login'}</button>
        </form>
        <button className="link-button" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
          {mode === 'signup' ? 'Already have an account? Login' : 'New here? Create an account'}
        </button>
        <p className="demo-note">Seed logins: customer@staysmart.local / customer-demo-password, aarav.host@staysmart.local / host-demo-password</p>
      </section>
    </main>
  );
}

function CustomerDashboard({ user, notify }) {
  const [filters, setFilters] = useState(() => {
    try {
      return { ...emptyFilters, ...JSON.parse(localStorage.getItem('staySmartFilters')) };
    } catch {
      return emptyFilters;
    }
  });
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [booking, setBooking] = useState({ checkIn: '', checkOut: '', guests: '1' });
  const [availability, setAvailability] = useState({ bookedDates: [], bookedRanges: [], availableRanges: [] });
  const [offer, setOffer] = useState({ offeredPrice: '', message: '' });
  const [review, setReview] = useState({ rating: '5', comment: '' });
  const [payment, setPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentError, setPaymentError] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);

  const loadListings = async () => {
    setLoading(true);
    setError('');
    localStorage.setItem('staySmartFilters', JSON.stringify(filters));
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
      const { data } = await api.get('/listings', { params });
      setListings(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load stays');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  useEffect(() => {
    let active = true;
    const loadReadyPayment = async () => {
      try {
        const { data } = await api.get('/bookings', { params: { userId: user.id } });
        if (!active) return;
        const dismissed = getDismissedPaymentIds(user.id);
        const ready = data.find((item) => ['payment_pending', 'approved'].includes(item.status) && !dismissed.includes(Number(item.id)));
        if (ready) setPayment((current) => current || toPaymentPayload(ready));
      } catch (err) {
        console.warn('Payment status check failed', err.response?.status);
      }
    };
    loadReadyPayment();
    const timer = window.setInterval(loadReadyPayment, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user.id]);

  const openListing = async (listing) => {
    if (!listing?.id) {
      notify('Stay details could not be loaded');
      return;
    }
    try {
      const { data } = await api.get(`/listings/${listing.id}`);
      let nextAvailability = {
        bookedDates: data.bookedDates || [],
        bookedRanges: data.bookedRanges || [],
        availableRanges: data.availability || []
      };
      try {
        const availabilityResponse = await api.get(`/listings/${listing.id}/availability`);
        nextAvailability = availabilityResponse.data;
      } catch (availabilityErr) {
        console.warn('Availability endpoint unavailable; using listing detail fallback', availabilityErr.response?.status);
      }
      setSelected(data);
      setAvailability(nextAvailability);
      setBooking({ checkIn: filters.checkIn, checkOut: filters.checkOut, guests: filters.guests || '1' });
      setOffer({ offeredPrice: Math.round(Number(data.base_price) * 0.9), message: 'Would you be open to this rate?' });
    } catch (err) {
      notify(err.response?.data?.message || 'Stay details could not be loaded');
    }
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    localStorage.removeItem('staySmartFilters');
    setLoading(true);
    api.get('/listings', { params: { guests: emptyFilters.guests } })
      .then(({ data }) => setListings(data))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load stays'))
      .finally(() => setLoading(false));
  };

  const book = async () => {
    if (!booking.checkIn || !booking.checkOut) {
      notify('Please select check-in and check-out dates');
      return;
    }
    if (includesBookedDate(availability.bookedDates, booking.checkIn, booking.checkOut)) {
      notify('These dates are already booked');
      return;
    }
    try {
      const { data } = await api.post('/bookings', {
        listingId: selected.id,
        guestId: user.id,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: booking.guests
      });
      if (data.status === 'payment_pending' || data.status === 'approved') {
        setPayment(toPaymentPayload({ ...data, listingTitle: data.listingTitle || selected.title, checkIn: booking.checkIn, checkOut: booking.checkOut, guests: booking.guests }));
        notify('Booking approved. Complete payment to confirm.');
      } else {
        notify('Booking request sent to host');
      }
      const availabilityResponse = await api.get(`/listings/${selected.id}/availability`);
      setAvailability(availabilityResponse.data);
      setSelected(null);
      loadListings();
    } catch (err) {
      notify(err.response?.data?.message || 'Booking failed');
    }
  };

  const confirmPayment = async () => {
    if (!payment) return;
    setPaymentLoading(true);
    setPaymentError('');
    try {
      await api.patch(`/bookings/${payment.id}/pay`, { userId: user.id, paymentMethod });
      notify('Payment successful. Booking confirmed.');
      setPayment(null);
      loadListings();
    } catch (err) {
      const message = err.response?.data?.message || 'Payment failed. Booking was not confirmed.';
      setPaymentError(message);
      notify(message);
    } finally {
      setPaymentLoading(false);
    }
  };

  const cancelPayment = async () => {
    if (!payment) return;
    setPaymentLoading(true);
    setPaymentError('');
    try {
      await api.patch(`/bookings/${payment.id}/payment-cancel`, { userId: user.id });
      dismissPaymentId(user.id, payment.id);
      notify('Payment cancelled. Booking was not confirmed.');
      setPayment(null);
      loadListings();
    } catch (err) {
      const message = err.response?.data?.message || 'Payment could not be cancelled';
      setPaymentError(message);
      notify(message);
    } finally {
      setPaymentLoading(false);
    }
  };

  const negotiate = async () => {
    try {
      await api.post('/negotiations', {
        listingId: selected.id,
        guestId: user.id,
        offeredPrice: offer.offeredPrice,
        message: offer.message
      });
      notify('Negotiation started with the host');
    } catch (err) {
      notify(err.response?.data?.message || 'Negotiation failed');
    }
  };

  const submitReview = async () => {
    await api.post('/reviews', { listingId: selected.id, userId: user.id, rating: review.rating, comment: review.comment });
    notify('Review published');
    openListing(selected);
  };

  const totalNights = nightsBetween(booking.checkIn, booking.checkOut);
  const price = selected ? priceBreakdown(selected.base_price, totalNights) : null;
  const blockedSelection = includesBookedDate(availability.bookedDates, booking.checkIn, booking.checkOut);

  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Bangalore to Manali</p>
        <h1>Book stays with clear prices, flexible offers, and local hosts.</h1>
      </section>
      <section className="filters">
        <input placeholder="Search location, city, or place" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
        <input type="date" value={filters.checkIn} onChange={(e) => setFilters({ ...filters, checkIn: e.target.value })} />
        <input type="date" value={filters.checkOut} onChange={(e) => setFilters({ ...filters, checkOut: e.target.value })} />
        <input type="number" placeholder="Guests" min="1" value={filters.guests} onChange={(e) => setFilters({ ...filters, guests: e.target.value })} />
        <input type="number" placeholder="Max price" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
        <select value={filters.rating} onChange={(e) => setFilters({ ...filters, rating: e.target.value })}>
          <option value="">Any rating</option>
          <option value="4">4.0+</option>
          <option value="4.5">4.5+</option>
          <option value="4.8">4.8+</option>
        </select>
        <button className="primary-button" onClick={loadListings}>Search</button>
        <button className="secondary-button" onClick={clearFilters}>Clear Filters</button>
      </section>
      {error && <p className="error">{error}</p>}
      {loading ? <EmptyState title="Finding stays..." /> : (
        <section className="listing-grid">
          {listings.map((listing) => <ListingCard key={listing.id} listing={listing} onOpen={() => openListing(listing)} />)}
          {!listings.length && <EmptyState title="No stays match these filters" />}
        </section>
      )}
      {payment && (
        <PaymentModal
          payment={payment}
          method={paymentMethod}
          setMethod={setPaymentMethod}
          onConfirm={confirmPayment}
          onCancel={cancelPayment}
          loading={paymentLoading}
          error={paymentError}
        />
      )}
      {selected && (
        <div className="modal-backdrop">
          <section className="listing-modal">
            <button className="close-button" onClick={() => setSelected(null)}>Close</button>
            <ImageGallery images={selected.images?.length ? selected.images : [selected.image_url]} title={selected.title} />
            <div className="modal-grid">
              <div>
                <p className="eyebrow">{selected.city} hosted by {selected.host_name}</p>
                <h2>{selected.title}</h2>
                <p>{selected.description}</p>
                <div className="amenities">{selected.amenities?.map((item) => <span key={item}>{item}</span>)}</div>
                <h3>Recent reviews</h3>
                <AvailabilityCalendar
                  bookedDates={availability.bookedDates}
                  checkIn={booking.checkIn}
                  checkOut={booking.checkOut}
                  onSelect={(date) => {
                    if (!booking.checkIn || (booking.checkIn && booking.checkOut) || date <= booking.checkIn) setBooking({ ...booking, checkIn: date, checkOut: '' });
                    else setBooking({ ...booking, checkOut: date });
                  }}
                />
                {selected.recentReviews?.length ? selected.recentReviews.map((item) => (
                  <article className="review" key={item.id}><strong>{item.user_name}</strong><span>{'★'.repeat(item.rating)}</span><p>{item.comment}</p></article>
                )) : <p className="muted">No reviews yet.</p>}
                <div className="review-form">
                  <select value={review.rating} onChange={(e) => setReview({ ...review, rating: e.target.value })}>
                    {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} stars</option>)}
                  </select>
                  <input placeholder="Write a short review" value={review.comment} onChange={(e) => setReview({ ...review, comment: e.target.value })} />
                  <button onClick={submitReview}>Post review</button>
                </div>
              </div>
              <aside className="booking-card">
                <strong>{formatCurrency(selected.base_price)} / night</strong>
                <span>★ {Number(selected.rating).toFixed(1)} ({selected.reviews_count} reviews)</span>
                <label>Check-in<input type="date" value={booking.checkIn} onChange={(e) => setBooking({ ...booking, checkIn: e.target.value })} required /></label>
                <label>Check-out<input type="date" value={booking.checkOut} min={booking.checkIn} onChange={(e) => setBooking({ ...booking, checkOut: e.target.value })} required /></label>
                <input type="number" min="1" max={selected.max_guests} value={booking.guests} onChange={(e) => setBooking({ ...booking, guests: e.target.value })} />
                {blockedSelection && <p className="error">These dates are already booked</p>}
                <div className="price-breakdown">
                  <span>{totalNights || 0} nights</span><strong>{formatCurrency(price?.subtotal)}</strong>
                  <span>Service fee</span><strong>{formatCurrency(price?.serviceFee)}</strong>
                  <span>Taxes</span><strong>{formatCurrency(price?.taxes)}</strong>
                  <span>Total</span><strong>{formatCurrency(price?.total)}</strong>
                </div>
                <div className="policy-box">
                  <strong>Cancellation policy</strong>
                  <span>Full refund 72 hours before check-in, 50% refund until 24 hours before check-in, no refund after check-in.</span>
                </div>
                <button className="primary-button" onClick={book} disabled={!booking.checkIn || !booking.checkOut || totalNights <= 0 || blockedSelection}>Book Now</button>
                <hr />
                <input type="number" value={offer.offeredPrice} onChange={(e) => setOffer({ ...offer, offeredPrice: e.target.value })} />
                <textarea value={offer.message} onChange={(e) => setOffer({ ...offer, message: e.target.value })} />
                <button className="secondary-button" onClick={negotiate}>Negotiate</button>
              </aside>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function ListingCard({ listing, onOpen }) {
  return (
    <article className="stay-card">
      <img src={listing.images?.[0] || listing.image_url} alt={listing.title} />
      <div>
        <p className="card-meta">{listing.city} · up to {listing.max_guests} guests</p>
        <h3>{listing.title}</h3>
        <p>{listing.address}</p>
        <div className="amenities compact">{listing.amenities?.slice(0, 4).map((item) => <span key={item}>{item}</span>)}</div>
        <footer>
          <strong>{formatCurrency(listing.base_price)} / night</strong>
          <span>★ {Number(listing.rating).toFixed(1)} ({listing.reviews_count})</span>
        </footer>
        <button className="primary-button" onClick={onOpen}>View stay</button>
      </div>
    </article>
  );
}

function AvailabilityCalendar({ bookedDates, checkIn, checkOut, onSelect }) {
  const booked = new Set(bookedDates || []);
  return (
    <section className="availability-panel">
      <div className="calendar-head">
        <h3>Booking calendar</h3>
        <div><span className="legend available"></span>Available <span className="legend booked"></span>Booked</div>
      </div>
      <div className="calendar-grid">
        {nextCalendarDays().map((date) => {
          const isBooked = booked.has(date);
          const isSelected = date === checkIn || date === checkOut || (checkIn && checkOut && date > checkIn && date < checkOut);
          return (
            <button
              key={date}
              type="button"
              className={`${isBooked ? 'booked-day' : 'available-day'} ${isSelected ? 'selected-day' : ''}`}
              disabled={isBooked}
              onClick={() => onSelect(date)}
            >
              <span>{new Date(date).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              <strong>{new Date(date).getDate()}</strong>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function PaymentPanel({ payment, method, setMethod, onConfirm, onCancel, loading = false, error = '' }) {
  const methods = ['UPI', 'Credit/Debit Card', 'Net Banking', 'Wallet'];
  return (
    <section className="payment-panel">
      <div className="payment-head">
        <div>
          <p className="eyebrow">Secure demo checkout</p>
          <h3>Complete payment</h3>
        </div>
      </div>
      <div className="payment-summary">
        <span>Stay</span><strong>{payment.listingTitle}</strong>
        <span>Dates</span><strong>{payment.checkIn} to {payment.checkOut}</strong>
        <span>Guests</span><strong>{payment.guests}</strong>
        <span>Nights</span><strong>{payment.nights}</strong>
        <span>Subtotal</span><strong>{formatCurrency(payment.subtotal)}</strong>
        <span>Service fee</span><strong>{formatCurrency(payment.serviceFee)}</strong>
        <span>Taxes</span><strong>{formatCurrency(payment.taxes)}</strong>
        <span>Total payable</span><strong>{formatCurrency(payment.totalPrice)}</strong>
      </div>
      <div className="payment-methods">
        {methods.map((item) => (
          <button type="button" className={method === item ? 'selected-method' : ''} key={item} onClick={() => setMethod(item)}>{item}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      <div className="payment-actions">
        <button className="primary-button" onClick={onConfirm} disabled={loading}>{loading ? 'Processing...' : 'Proceed Payment'}</button>
        {onCancel && <button className="secondary-button" onClick={onCancel} disabled={loading}>Cancel Payment</button>}
      </div>
    </section>
  );
}

function PaymentModal(props) {
  return (
    <div className="modal-backdrop payment-backdrop">
      <div className="payment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-title">
        <div className="payment-modal__top">
          <div>
            <p className="eyebrow">Booking approved</p>
            <h2 id="payment-title">Payment required to confirm</h2>
          </div>
        </div>
        <PaymentPanel {...props} />
      </div>
    </div>
  );
}

function HostDashboard({ user, notify }) {
  const [dashboard, setDashboard] = useState({ properties: [], bookings: [], negotiations: [], earnings: 0 });
  const [property, setProperty] = useState(emptyProperty);
  const [verification, setVerification] = useState({ phone: '', bio: '', governmentIdProof: '', phoneVerified: false, addressVerified: false });
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    const { data } = await api.get(`/host/${user.id}/dashboard`);
    setDashboard(data);
    setVerification({
      phone: data.host?.phone || '',
      bio: data.host?.bio || '',
      governmentIdProof: data.host?.government_id_proof || '',
      phoneVerified: Boolean(data.host?.phone_verified),
      addressVerified: Boolean(data.host?.address_verified)
    });
  };

  useEffect(() => {
    load();
  }, [user.id]);

  const saveProperty = async (event) => {
    event.preventDefault();
    const payload = { ...property, hostId: user.id };
    try {
      if (editingId) await api.put(`/listings/${editingId}`, payload);
      else await api.post('/listings', payload);
      setProperty(emptyProperty);
      setEditingId(null);
      notify(editingId ? 'Property updated and pending verification' : 'Property submitted for verification');
      load();
    } catch (err) {
      notify(err.response?.data?.message || 'Property save failed');
    }
  };

  const edit = (item) => {
    setEditingId(item.id);
    setProperty({
      title: item.title,
      description: item.description || '',
      city: item.city,
      address: item.address,
      contactInfo: item.contact_info || '',
      ownershipProofUrl: item.ownership_proof_url || '',
      basePrice: item.base_price,
      maxGuests: item.max_guests,
      amenities: item.amenities?.join(', ') || '',
      images: item.images?.join(', ') || item.image_url || '',
      availableFrom: item.availability?.[0]?.start_date?.slice(0, 10) || '',
      availableTo: item.availability?.[0]?.end_date?.slice(0, 10) || ''
    });
  };

  const remove = async (id) => {
    await api.delete(`/listings/${id}`, { params: { hostId: user.id } });
    notify('Property deleted');
    load();
  };

  const updateBooking = async (id, status) => {
    await api.patch(`/bookings/${id}/status`, { hostId: user.id, status });
    notify(`Booking ${status}`);
    load();
  };

  const saveVerification = async (event) => {
    event.preventDefault();
    const { data } = await api.patch(`/host/${user.id}/verification-profile`, verification);
    notify(`Host verification ${data.status}`);
    load();
  };

  const updateRefund = async (id, status) => {
    await api.patch(`/refunds/${id}/status`, { hostId: user.id, status });
    notify(`Refund ${status}`);
    load();
  };

  return (
    <main className="page">
      <section className="stats-row">
        <Stat label="Properties" value={dashboard.properties.length} />
        <Stat label="Bookings" value={dashboard.bookings.length} />
        <Stat label="Earnings" value={formatCurrency(dashboard.earnings)} />
      </section>
      <section className="panel host-verification">
        <div>
          <h2>Host verification</h2>
          <span className={`status-chip ${dashboard.host?.host_verification_status}`}>{dashboard.host?.host_verification_status || 'pending'}</span>
          <p className="muted">Verified hosts can publish public listings. Complete identity, phone, address, and profile checks.</p>
        </div>
        <form className="verification-grid" onSubmit={saveVerification}>
          <input placeholder="Phone number" value={verification.phone} onChange={(e) => setVerification({ ...verification, phone: e.target.value })} required />
          <input placeholder="Government ID proof URL/reference" value={verification.governmentIdProof} onChange={(e) => setVerification({ ...verification, governmentIdProof: e.target.value })} required />
          <textarea placeholder="Short host profile bio" value={verification.bio} onChange={(e) => setVerification({ ...verification, bio: e.target.value })} required />
          <label className="check-row"><input type="checkbox" checked={verification.phoneVerified} onChange={(e) => setVerification({ ...verification, phoneVerified: e.target.checked })} /> Phone verified</label>
          <label className="check-row"><input type="checkbox" checked={verification.addressVerified} onChange={(e) => setVerification({ ...verification, addressVerified: e.target.checked })} /> Address verified</label>
          <button className="primary-button">Submit verification</button>
        </form>
      </section>
      <section className="dashboard-grid">
        <form className="panel form-panel" onSubmit={saveProperty}>
          <h2>{editingId ? 'Edit property' : 'Add new stay'}</h2>
          <input placeholder="Title" value={property.title} onChange={(e) => setProperty({ ...property, title: e.target.value })} required />
          <textarea placeholder="Description" value={property.description} onChange={(e) => setProperty({ ...property, description: e.target.value })} />
          <div className="two-col">
            <input placeholder="City" value={property.city} onChange={(e) => setProperty({ ...property, city: e.target.value })} required />
            <input placeholder="Price per night" type="number" value={property.basePrice} onChange={(e) => setProperty({ ...property, basePrice: e.target.value })} required />
          </div>
          <input placeholder="Address" value={property.address} onChange={(e) => setProperty({ ...property, address: e.target.value })} required />
          <input placeholder="Contact info" value={property.contactInfo} onChange={(e) => setProperty({ ...property, contactInfo: e.target.value })} required />
          <input placeholder="Ownership or rental proof URL/reference" value={property.ownershipProofUrl} onChange={(e) => setProperty({ ...property, ownershipProofUrl: e.target.value })} required />
          <input placeholder="Amenities, comma separated" value={property.amenities} onChange={(e) => setProperty({ ...property, amenities: e.target.value })} />
          <input placeholder="Image URLs, comma separated" value={property.images} onChange={(e) => setProperty({ ...property, images: e.target.value })} required />
          <div className="three-col">
            <input type="number" min="1" placeholder="Max guests" value={property.maxGuests} onChange={(e) => setProperty({ ...property, maxGuests: e.target.value })} />
            <input type="date" value={property.availableFrom} onChange={(e) => setProperty({ ...property, availableFrom: e.target.value })} />
            <input type="date" value={property.availableTo} onChange={(e) => setProperty({ ...property, availableTo: e.target.value })} />
          </div>
          <button className="primary-button">{editingId ? 'Update for verification' : 'Submit for verification'}</button>
        </form>
        <section className="panel">
          <h2>Your properties</h2>
          {dashboard.properties.map((item) => (
            <article className="host-row" key={item.id}>
              <img src={item.images?.[0] || item.image_url} alt={item.title} />
              <div><strong>{item.title}</strong><p>{item.city} · {formatCurrency(item.base_price)}</p><span className={`status-chip ${item.verification_status}`}>{item.verification_status || 'pending'}</span></div>
              <button onClick={() => edit(item)}>Edit</button>
              <button onClick={() => remove(item.id)}>Delete</button>
            </article>
          ))}
          {!dashboard.properties.length && <EmptyState title="No properties listed yet" />}
        </section>
      </section>
      <section className="panel">
        <h2>Bookings for your properties</h2>
        {dashboard.bookings.map((booking) => (
          <article className="booking-row" key={booking.id}>
            <div><strong>{booking.title}</strong><p>{booking.guest_name} · {booking.guest_email || 'No email'} · {booking.check_in?.slice(0, 10)} to {booking.check_out?.slice(0, 10)}</p></div>
            <span className={`status-chip ${booking.status}`}>{booking.status}</span>
            <button onClick={() => updateBooking(booking.id, 'payment_pending')} disabled={booking.status !== 'pending'}>Approve</button>
            <button onClick={() => updateBooking(booking.id, 'rejected')}>Reject</button>
          </article>
        ))}
        {!dashboard.bookings.length && <EmptyState title="No bookings yet" />}
      </section>
      <section className="dashboard-grid">
        <section className="panel">
          <h2>Refund requests</h2>
          {dashboard.refunds?.map((refund) => (
            <article className="booking-row" key={refund.id}>
              <div><strong>{refund.title}</strong><p>{refund.guest_name} · {formatCurrency(refund.refund_amount)} · {refund.policy_type}</p></div>
              <span className={`status-chip ${refund.status}`}>{refund.status}</span>
              <button onClick={() => updateRefund(refund.id, 'refunded')}>Refunded</button>
              <button onClick={() => updateRefund(refund.id, 'rejected')}>Reject</button>
            </article>
          ))}
          {!dashboard.refunds?.length && <EmptyState title="No refund requests" />}
        </section>
        <section className="panel">
          <h2>Occupancy calendar</h2>
          <div className="data-list">
            {dashboard.occupancy?.map((item) => (
              <article key={item.id}>
                <strong>{item.title}</strong>
                <span>{item.check_in?.slice(0, 10)} to {item.check_out?.slice(0, 10)}</span>
                <span>{item.status}</span>
              </article>
            ))}
          </div>
          {!dashboard.occupancy?.length && <EmptyState title="No occupied dates" />}
        </section>
      </section>
    </main>
  );
}

function NegotiationCenter({ user, notify }) {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [dealBooking, setDealBooking] = useState({ checkIn: '', checkOut: '', guests: '1' });
  const [dealPayment, setDealPayment] = useState(null);
  const [dealPaymentMethod, setDealPaymentMethod] = useState('UPI');

  const loadThreads = async () => {
    const params = user.role === 'host' ? { hostId: user.id } : { userId: user.id };
    const { data } = await api.get('/negotiations', { params });
    setThreads(data);
    if (!active && data.length) setActive(data[0]);
  };

  const loadMessages = async (thread) => {
    if (!thread) return;
    const { data } = await api.get(`/negotiations/${thread.id}/messages`);
    setMessages(data);
  };

  useEffect(() => {
    loadThreads();
  }, [user.id, user.role]);

  useEffect(() => {
    loadMessages(active);
  }, [active?.id]);

  const send = async () => {
    await api.post(`/negotiations/${active.id}/messages`, { senderId: user.id, message, offerPrice: offerPrice || undefined });
    setMessage('');
    setOfferPrice('');
    notify(offerPrice ? 'Offer sent' : 'Message sent');
    loadMessages(active);
    loadThreads();
  };

  const updateStatus = async (status) => {
    await api.patch(`/negotiations/${active.id}/status`, { status, senderId: user.id });
    setActive({ ...active, status });
    notify(`Offer ${status}`);
    loadThreads();
    loadMessages(active);
  };

  const startNegotiatedBooking = async () => {
    if (!dealBooking.checkIn || !dealBooking.checkOut) {
      notify('Select dates for this offer');
      return;
    }
    try {
      const { data } = await api.post('/bookings', {
        listingId: active.listing_id,
        guestId: user.id,
        checkIn: dealBooking.checkIn,
        checkOut: dealBooking.checkOut,
        guests: dealBooking.guests,
        negotiatedPrice: active.current_price || active.offered_price,
        negotiationId: active.id
      });
      setDealPayment({ ...data, listingTitle: active.listing_title, checkIn: dealBooking.checkIn, checkOut: dealBooking.checkOut, guests: dealBooking.guests });
      notify('Negotiated offer held for payment');
    } catch (err) {
      notify(err.response?.data?.message || 'Could not book negotiated offer');
    }
  };

  const confirmDealPayment = async () => {
    try {
      await api.patch(`/bookings/${dealPayment.id}/pay`, { userId: user.id, paymentMethod: dealPaymentMethod });
      notify('Negotiated booking confirmed');
      setDealPayment(null);
      loadThreads();
    } catch (err) {
      notify(err.response?.data?.message || 'Payment failed');
    }
  };

  const latestOffer = [...messages].reverse().find((item) => item.offer_price);

  return (
    <main className="page chat-layout">
      <section className="panel thread-list">
        <h2>Negotiations</h2>
        {threads.map((thread) => (
          <button className={active?.id === thread.id ? 'thread active-thread' : 'thread'} key={thread.id} onClick={() => setActive(thread)}>
            <strong>{thread.listing_title}</strong>
            <span>{formatCurrency(thread.current_price || thread.offered_price)} · {thread.status}</span>
          </button>
        ))}
        {!threads.length && <EmptyState title="No negotiations yet" />}
      </section>
      <section className="panel chat-panel">
        {active ? (
          <>
            <div className="chat-head">
              <div><h2>{active.listing_title}</h2><p>{active.guest_name} ↔ {active.host_name}</p></div>
              <div className="offer-summary">
                <span>Original {formatCurrency(active.base_price)}</span>
                <span>Current {formatCurrency(active.current_price || active.offered_price)}</span>
                {latestOffer && <strong>Latest offer {formatCurrency(latestOffer.offer_price)}</strong>}
              </div>
              {user.role === 'host' && (
                <div>
                  <button onClick={() => updateStatus('accepted')}>Accept</button>
                  <button onClick={() => updateStatus('rejected')}>Reject</button>
                </div>
              )}
              {user.role !== 'host' && (
                <div>
                  <button onClick={() => updateStatus('accepted')}>Accept Offer</button>
                  <button onClick={() => updateStatus('rejected')}>Reject Offer</button>
                </div>
              )}
            </div>
            {user.role !== 'host' && active.status === 'accepted' && (
              <section className="deal-panel">
                <h3>Book accepted offer</h3>
                <input type="date" value={dealBooking.checkIn} onChange={(e) => setDealBooking({ ...dealBooking, checkIn: e.target.value })} />
                <input type="date" min={dealBooking.checkIn} value={dealBooking.checkOut} onChange={(e) => setDealBooking({ ...dealBooking, checkOut: e.target.value })} />
                <input type="number" min="1" value={dealBooking.guests} onChange={(e) => setDealBooking({ ...dealBooking, guests: e.target.value })} />
                <button className="secondary-button" onClick={startNegotiatedBooking}>Continue to Payment</button>
                {dealPayment && <PaymentPanel payment={dealPayment} method={dealPaymentMethod} setMethod={setDealPaymentMethod} onConfirm={confirmDealPayment} />}
              </section>
            )}
            <div className="messages">
              {messages.map((item) => (
                <article className={Number(item.sender_id) === Number(user.id) ? 'message mine' : 'message'} key={item.id}>
                  <strong>{item.sender_name} · {item.sender_role === 'host' ? 'Host' : 'Customer'}</strong>
                  {item.offer_price && <span className="offer-chip">{formatCurrency(item.offer_price)}</span>}
                  <p>{item.message}</p>
                  <small>{new Date(item.created_at).toLocaleString()}</small>
                </article>
              ))}
            </div>
            <div className="message-box">
              <input type="number" placeholder={user.role === 'host' ? 'Counter offer rate' : 'New proposed rate'} value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} />
              <textarea placeholder="Write a message" value={message} onChange={(e) => setMessage(e.target.value)} />
              <button className="primary-button" onClick={send} disabled={!message && !offerPrice}>Send</button>
            </div>
          </>
        ) : <EmptyState title="Choose a negotiation" />}
      </section>
    </main>
  );
}

function ProfilePage({ user, theme, setTheme, notify }) {
  const [profile, setProfile] = useState(null);
  const [profilePayment, setProfilePayment] = useState(null);
  const [profilePaymentMethod, setProfilePaymentMethod] = useState('UPI');
  const [profilePaymentError, setProfilePaymentError] = useState('');
  const [profilePaymentLoading, setProfilePaymentLoading] = useState(false);
  const loadProfile = () => api.get(`/profile/${user.id}`).then(({ data }) => setProfile(data));
  useEffect(() => {
    loadProfile();
  }, [user.id]);

  useEffect(() => {
    if (!profile || profilePayment) return;
    const ready = profile.bookings?.find((item) => ['payment_pending', 'approved'].includes(item.status));
    if (ready) setProfilePayment(toPaymentPayload(ready));
  }, [profile, profilePayment]);

  if (!profile) return <main className="page"><EmptyState title="Loading profile..." /></main>;
  const upcoming = profile.bookings.filter(isUpcomingBooking);
  const history = profile.bookings.filter((item) => !isUpcomingBooking(item));

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    await api.patch(`/profile/${user.id}/theme`, { theme: nextTheme });
    notify(`${nextTheme === 'dark' ? 'Dark' : 'Light'} theme saved`);
  };

  const requestCancellation = async (booking) => {
    try {
      const preview = await api.get(`/bookings/${booking.id}/refund-preview`);
      const reason = `Customer requested cancellation. ${preview.data.label}`;
      await api.post(`/bookings/${booking.id}/cancel`, { userId: user.id, reason });
      notify(`Refund requested: ${formatCurrency(preview.data.amount)}`);
      loadProfile();
    } catch (err) {
      notify(err.response?.data?.message || 'Cancellation request failed');
    }
  };

  const openPayment = (booking) => {
    setProfilePaymentError('');
    setProfilePayment(toPaymentPayload(booking));
  };

  const confirmProfilePayment = async () => {
    if (!profilePayment) return;
    setProfilePaymentLoading(true);
    setProfilePaymentError('');
    try {
      await api.patch(`/bookings/${profilePayment.id}/pay`, { userId: user.id, paymentMethod: profilePaymentMethod });
      notify('Payment confirmed and booking completed');
      setProfilePayment(null);
      loadProfile();
    } catch (err) {
      const message = err.response?.data?.message || 'Payment failed. Booking was not confirmed.';
      setProfilePaymentError(message);
      notify(message);
    } finally {
      setProfilePaymentLoading(false);
    }
  };

  const cancelProfilePayment = async () => {
    if (!profilePayment) return;
    setProfilePaymentLoading(true);
    setProfilePaymentError('');
    try {
      await api.patch(`/bookings/${profilePayment.id}/payment-cancel`, { userId: user.id });
      notify('Payment cancelled. Booking was not confirmed.');
      setProfilePayment(null);
      loadProfile();
    } catch (err) {
      const message = err.response?.data?.message || 'Payment could not be cancelled';
      setProfilePaymentError(message);
      notify(message);
    } finally {
      setProfilePaymentLoading(false);
    }
  };

  return (
    <main className="page">
      <section className="profile-hero panel">
        <div><p className="eyebrow">{user.role}</p><h1>{profile.user.name}</h1><p>{profile.user.email}</p></div>
        <button className="secondary-button" onClick={toggleTheme}>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
        {user.role === 'host' && <Stat label="Host earnings" value={formatCurrency(profile.earnings)} />}
      </section>
      {user.role === 'host' ? (
        <section className="dashboard-grid">
          <div className="panel"><h2>Listed properties</h2><DataList rows={profile.properties} empty="No properties yet" /></div>
          <div className="panel"><h2>Booking requests</h2><DataList rows={profile.hostBookings} empty="No bookings yet" /></div>
        </section>
      ) : (
        <section className="dashboard-grid">
          <div className="panel">
            <h2>Upcoming stays</h2>
            {profilePayment && (
              <PaymentModal
                payment={profilePayment}
                method={profilePaymentMethod}
                setMethod={setProfilePaymentMethod}
                onConfirm={confirmProfilePayment}
                onCancel={cancelProfilePayment}
                loading={profilePaymentLoading}
                error={profilePaymentError}
              />
            )}
            {upcoming.map((booking) => (
              <article className={`booking-row booking-row--${booking.status}`} key={booking.id}>
                <div><strong>{booking.title}</strong><p>{booking.check_in?.slice(0, 10)} to {booking.check_out?.slice(0, 10)} · {formatCurrency(booking.total_price)}</p></div>
                <div className="booking-price">
                  <strong>{formatCurrency(booking.total_price)}</strong>
                  <span className={`status-chip ${booking.status}`}>{bookingStatusLabel(booking.status)}</span>
                </div>
                <div className="booking-actions">
                  <button onClick={() => openPayment(booking)} disabled={booking.status !== 'payment_pending' && booking.status !== 'approved'}>Pay</button>
                  <button onClick={() => requestCancellation(booking)} disabled={!['confirmed'].includes(booking.status)}>Cancel/refund</button>
                </div>
              </article>
            ))}
            {!upcoming.length && <EmptyState title="No upcoming stays" />}
          </div>
          <div className="panel"><h2>Booking history</h2><DataList rows={history} empty="No past bookings" /></div>
          <div className="panel"><h2>Refund requests</h2><DataList rows={profile.refunds} empty="No refund requests" /></div>
        </section>
      )}
    </main>
  );
}

function ImageGallery({ images, title }) {
  return (
    <div className="gallery">
      {images.slice(0, 3).map((image, index) => <img key={image} src={image} alt={`${title} ${index + 1}`} />)}
    </div>
  );
}

function Stat({ label, value }) {
  return <article className="stat"><span>{label}</span><strong>{value}</strong></article>;
}

function DataList({ rows, empty }) {
  if (!rows?.length) return <EmptyState title={empty} />;
  return (
    <div className="data-list">
      {rows.slice(0, 8).map((row) => (
        <article key={`${row.id}-${row.title || row.listing_title || row.email}`}>
          <strong>{row.title || row.listing_title || row.name || row.guest_name}</strong>
          <span>{row.city || row.status || row.email || ''}</span>
          {row.total_price && <span>{formatCurrency(row.total_price)}</span>}
          {row.rating && <span>★ {row.rating}</span>}
        </article>
      ))}
    </div>
  );
}

function EmptyState({ title }) {
  return <div className="empty-state">{title}</div>;
}

export default App;
