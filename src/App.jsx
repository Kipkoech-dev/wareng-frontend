import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Link, useParams, useNavigate } from 'react-router-dom'
import './App.css'

const API = 'https://wareng-backend.onrender.com/api'

const formatDeparture = (d) => {
  if (!d) return "";
  return new Date(d).toLocaleString("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

function Home() {
  const [buses, setBuses] = useState([])
  const [selectedBus, setSelectedBus] = useState(null)
  const [form, setForm] = useState({ passenger_name: '', passenger_phone: '', id_number: '', boarding_point: '', dropoff_point: '', next_of_kin_phone: '' })
  const [isBooking, setIsBooking] = useState(false) 
  const [pickedSeats, setPickedSeats] = useState([])
  const [bookings, setBookings] = useState([]);
  const [createdBooking, setCreatedBooking] = useState(null)
  const [searchFrom, setSearchFrom] = useState('All')
  const navigate = useNavigate()
  const [lastBookingId, setLastBookingId] = useState(null)

  const loadBuses = () => { 
  fetch(API + '/buses/').then(r=>r.json()).then(setBuses);
  fetch(API + '/bookings/').then(r=>r.json()).then(d => setBookings(Array.isArray(d) ? d : d.results || []));
  }  
const bookedSeats = selectedBus ? bookings
  .filter(b => b.bus === selectedBus.id || b.bus_details?.id === selectedBus.id)
  .flatMap(b => (b.seat_numbers || "").split(",").map(s => parseInt(s.trim())).filter(n => !isNaN(n)))
  : [];
  useEffect(()=>{
  loadBuses()
  const savedId = localStorage.getItem('wareng_last_booking')
  if(savedId) setLastBookingId(savedId)
}, [])

  const openBus = (bus) => {
    setSelectedBus(bus)
    setPickedSeats([])
    setForm({ passenger_name: '', passenger_phone: '', id_number: '', boarding_point: '', dropoff_point: '',next_of_kin_name: '', next_of_kin_phone: '' })
  }

const handleBooking = async (e) => {
  e.preventDefault()
  if(isBooking) return
  if(pickedSeats.length === 0){ alert('Please pick at least 1 seat'); return }

  if (form.passenger_phone.length !== 10) {
  alert('Please enter a correct M-Pesa number. Example: 0712345678');
  return;
}
  const ok = window.confirm('M-Pesa pop-up will go to ' + form.passenger_phone + '. Is this your M-Pesa number you are holding? Click OK to continue, Cancel to change number.');
  if (!ok) return;
  setIsBooking(true)
  try {
    const res = await fetch(API + '/bookings/', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        bus: selectedBus.id,
        passenger_name: form.passenger_name,
        passenger_phone: form.passenger_phone,
        id_number: form.id_number,
        boarding_point: form.boarding_point,
        dropoff_point: form.dropoff_point,
        next_of_kin_phone: form.next_of_kin_phone,
        seats_booked: pickedSeats.length,
        seat_numbers: pickedSeats.join(","),
        total_amount: pickedSeats.length * parseFloat(selectedBus.price)
      })
    })
    if(res.ok){
      const saved = await res.json()
      localStorage.setItem('wareng_last_booking', saved.id);
      localStorage.setItem('wareng_last_phone', saved.passenger_phone); 
      setCreatedBooking({...saved, bus_name: selectedBus.bus_name, route: `${selectedBus.source} → ${selectedBus.destination}`})
      setSelectedBus(null); setPickedSeats([]); loadBuses()
    } else {
      const errData = await res.json().catch(()=>({}))
      console.log('BOOKING ERROR:', errData)
      alert('Booking failed: ' + JSON.stringify(errData))
    }
  } catch(e){ alert('Network error') }
  finally { setIsBooking(false) }
}

  const trackingLink = createdBooking ? window.location.origin + '/track/' + createdBooking.id : ''
  const filteredBuses = searchFrom === 'All' ? buses : buses.filter(b => b.source === searchFrom)
  const towns = ['All', 'Eldoret', 'Nairobi', 'Kisumu', 'Nakuru', 'Kitale', 'Kakamega']

  return (
    <div className="page">
      <div className="top-bar">
        <div className="logo">W</div>
        <div>
          <h1 className="title">WARENG SACCO</h1>
          <p className="subtitle">Eldoret - Nairobi - Kisumu - Nakuru - Kitale - Kericho - Kaplong - Bomet</p>
        </div>
      </div>

      <div className="track-link-wrap"><Link to="/track" className="track-link">Track My Booking</Link></div>
      {lastBookingId && (
        <div style={{background:'#fff3cd', border:'2px solid #f59e0b', borderRadius:'12px', padding:'12px', margin:'10px 16px', textAlign:'center'}}>
          <strong>Welcome back!</strong><br/>
          Your last booking is <strong>#{lastBookingId}</strong>
          <br/>
          <button onClick={()=>navigate('/track/' + lastBookingId)} style={{marginTop:'8px', background:'#16a34a', color:'#fff', border:'none', padding:'10px 18px', borderRadius:'8px', fontWeight:'bold'}}>
            View My Booking #{lastBookingId}
          </button>
          <button onClick={()=>{localStorage.removeItem('wareng_last_booking'); setLastBookingId(null)}} style={{marginLeft:'8px', background:'transparent', border:'none', color:'#666', fontSize:'12px'}}>
            Hide
          </button>
        </div>
      )}

      <div className="search-box">
        <label>From:</label>
        <select value={searchFrom} onChange={e=>setSearchFrom(e.target.value)} className="select">
          {towns.map(t=>(<option key={t} value={t}>{t}</option>))}
        </select>
      </div>

      <p className="found">{filteredBuses.length} vehicles found</p>

      {filteredBuses.map(bus=>(
        <div key={bus.id} className="bus-card">
          <div>
            <strong>{bus.bus_name}</strong>
            <div className="route">
              <span>FROM: {bus.source}</span>
              <span style={{color:"#1a4dff", margin:"0 6px", fontWeight:"bold"}}> → </span>
              <span>TO: {bus.destination}</span>
            </div>
            <div className="seats-info">🕒 {formatDeparture(bus.departure_time)}</div>
            <div className="seats-info">💺 {bus.available_seats} / {bus.total_seats} seats left</div>
          </div>
          <div className="bus-right"><div className="price">Ksh {bus.price}</div><button onClick={()=>openBus(bus)} className="btn-book">Book</button></div>
        </div>
      ))}

      {filteredBuses.length === 0 && <p className="empty">No vehicles for this route. Try All.</p>}

      {selectedBus && (
        <div className="modal-overlay">
          <div className="modal">
            <h2 className="modal-title">Book {selectedBus.bus_name}</h2>
            <p className="modal-sub">FROM: {selectedBus.source} → TO: {selectedBus.destination} • 🕒 {formatDeparture(selectedBus.departure_time)} • Ksh {selectedBus.price} / seat</p>
            <form onSubmit={handleBooking}>
              <div className="form-grid">
              <input className="input" placeholder="Full Name" value={form.passenger_name} onChange={e=>setForm({...form, passenger_name:e.target.value})} required />
              <input className="input" placeholder="M-pesa number e.g. 07..." value={form.passenger_phone} onChange={e=>setForm({...form, passenger_phone:e.target.value})} required />
              <input className="input" placeholder="ID / Passport Number" value={form.id_number} onChange={e=>setForm({...form, id_number:e.target.value})} required />
              <input className="input" placeholder="Boarding Point e.g. Eldoret" value={form.boarding_point} onChange={e=>setForm({...form, boarding_point:e.target.value})} required />
              <input className="input" placeholder="Drop-off Point e.g. Nairobi" value={form.dropoff_point} onChange={e=>setForm({...form, dropoff_point:e.target.value})} required />
              <input className="input" placeholder="Next of Kin Phone e.g. 07..." value={form.next_of_kin_phone} onChange={e=>setForm({...form, next_of_kin_phone:e.target.value})} required />
              </div>

              <p className="seat-label">Pick Your Seat(s) - Tap to select</p>
              <p className="seats-left-info">{selectedBus.available_seats} seats left out of {selectedBus.total_seats} • Green = Free • Grey = Booked • Orange = Your Pick</p>
                <div className="car-layout">
                  {/* FRONT ROW: Driver + Seat 1 */}
                  <div className="seat-row front-row">
                    <div className="driver-seat">🚗<br/>Driver</div>
                    <div className="aisle"></div>
                    <div
                      key={1}
                      onClick={() => {
                        if (bookedSeats.includes(1)) return;
                        if (pickedSeats.includes(1)) setPickedSeats(pickedSeats.filter(s => s !== 1));
                        else if (pickedSeats.length < 5) setPickedSeats([...pickedSeats, 1]);
                        else alert('Max 5 seats per booking');
                      }}
                      className={bookedSeats.includes(1) ? 'seat seat-booked' : pickedSeats.includes(1) ? 'seat seat-picked' : 'seat'}
                    >{1}</div>
                  </div>

                  {/* BACK ROWS: 2 seats | aisle | 2 seats */}
                  {Array.from({ length: Math.ceil((selectedBus.total_seats - 1) / 4) }, (_, rowIdx) => {
                    const rowSeats = [2,3,4,5].map(n => n + rowIdx * 4).filter(n => n <= selectedBus.total_seats);
                    return (
                      <div key={rowIdx} className="seat-row">
                        {rowSeats.slice(0,2).map(seatNum => (
                          <div key={seatNum}
                            onClick={() => {
                              if (bookedSeats.includes(seatNum)) return;
                              if (pickedSeats.includes(seatNum)) setPickedSeats(pickedSeats.filter(s => s !== seatNum));
                              else if (pickedSeats.length < 5) setPickedSeats([...pickedSeats, seatNum]);
                              else alert('Max 5 seats per booking');
                            }}
                            className={bookedSeats.includes(seatNum) ? 'seat seat-booked' : pickedSeats.includes(seatNum) ? 'seat seat-picked' : 'seat'}
                          >{seatNum}</div>
                        ))}
                        <div className="aisle"></div>
                        {rowSeats.slice(2).map(seatNum => (
                          <div key={seatNum}
                            onClick={() => {
                              if (bookedSeats.includes(seatNum)) return;
                              if (pickedSeats.includes(seatNum)) setPickedSeats(pickedSeats.filter(s => s !== seatNum));
                              else if (pickedSeats.length < 5) setPickedSeats([...pickedSeats, seatNum]);
                              else alert('Max 5 seats per booking');
                            }}
                            className={bookedSeats.includes(seatNum) ? 'seat seat-booked' : pickedSeats.includes(seatNum) ? 'seat seat-picked' : 'seat'}
                          >{seatNum}</div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              <p className="picked-info">Picked: <strong>{pickedSeats.join(', ') || 'None'}</strong> - {pickedSeats.length} seat(s) = <strong className="green">Ksh {pickedSeats.length * parseFloat(selectedBus.price)}</strong></p>

              <div className="form-row"><button type="button" onClick={()=>setSelectedBus(null)} className="btn-cancel">Cancel</button><button type="submit" className="btn-confirm" disabled={isBooking}>{isBooking ? 'Booking... Please Wait...' : `Book ${pickedSeats.length} Seat(s)`}</button></div>
            </form>
          </div>
        </div>
      )}

      {createdBooking && (
        <div className="modal-overlay modal-overlay-dark">
          <div className="success-card">
            <div className="big-emoji">Booking Created!</div><h2>WARENG SACCO</h2>
            <p>ID: <strong>#{createdBooking.id}</strong> - {createdBooking.route}</p>
            <p>Seats: <strong>{createdBooking.seat_numbers}</strong> - Total: <strong>Ksh {createdBooking.total_amount}</strong></p>
            <div className="link-box"><strong>Customer Tracking Link:</strong><br/>{trackingLink}</div>
            <div className="form-row">
              <button onClick={()=>{navigator.clipboard.writeText(trackingLink); alert('Link copied! Send via WhatsApp')}} className="btn-whatsapp">Copy Link</button>
              <button onClick={()=>navigate('/track/' + createdBooking.id)} className="btn-pay">Pay Now</button>
            </div>
            <button onClick={()=>{
              const ok = window.confirm(
                `⚠️ Wait!\n\nYour Booking ID is #${createdBooking.id}\n\nHave you screenshot it or sent it to your WhatsApp?\n\nPress OK to close, Cancel to stay and copy it.`
              );
              if(ok) setCreatedBooking(null);
            }} className="btn-close">Close</button>
          </div>
        </div>
      )}

      <div className="footer">
        <p><strong>Wareng Sacco Offices:</strong> Eldoret Town, Nairobi Town, Kericho Town, Kisumu Town </p>
        <p>Call: 0707 920 546 | M-Pesa Till: 000000</p>
      </div>
    </div>
  )
}

function TrackPage() {
  const { id } = useParams()
  const [bookingId, setBookingId] = useState(id || '')
  const [booking, setBooking] = useState(null)
  const [mpesaStep, setMpesaStep] = useState(null)

const fetchBooking = async (bid) => {
  const res = await fetch(API + '/bookings/' + bid + '/')
  if (res.ok) {
    const data = await res.json();
    setBooking(data)
  } else {
    setBooking(null)
    alert('Booking not found')
  }
}
  useEffect(()=>{ if(id) fetchBooking(id) }, [id])

const payNow = async () => {
  if (!booking) return;
  setMpesaStep('paying')
  try {
    const res = await fetch(API + '/bookings/' + booking.id + '/pay/', { method: 'POST' })
    const data = await res.json()
    console.log('PAY RESULT:', data)

    if (!res.ok) {
      alert('Payment failed: ' + (data.error || data.detail || 'Try again'))
      setMpesaStep(null)
      return
    }

    // STK sent - DO NOT mark as paid. Stay PENDING and wait for real callback.
    setBooking(prev => ({ ...prev, payment_status: 'pending' }))
    setMpesaStep('paying')

    // Poll server every 3 seconds for up to 2 minutes
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 3000))
      const check = await fetch(API + '/bookings/' + booking.id + '/')
      if (check.ok) {
        const fresh = await check.json()
        setBooking(fresh)
        if (fresh.payment_status === 'paid') {
          setMpesaStep('success')
          return
        }
        if (fresh.payment_status === 'failed') {
          setMpesaStep(null)
          return
        }
      }
    }
    // Timeout - still pending, let user check again
    setMpesaStep(null)
    alert('Still waiting for M-Pesa. If you paid, refresh Track page.')
    fetchBooking(booking.id)

  } catch (e) {
    alert('Payment failed, try again')
    setMpesaStep(null)
  }
}

  return (
    <div className="track-page">
      <Link to="/" className="back-link">Back to Cars</Link>
      <h1 className="track-title">Track Booking</h1>
      {!booking && (
        <div className="track-search">
          <input className="track-input" placeholder="Enter Booking ID e.g. 15" value={bookingId} onChange={e=>setBookingId(e.target.value)} />
          <button onClick={()=>fetchBooking(bookingId)} className="btn-track">Track</button>
        </div>
      )}
      {booking && (
        <div className="booking-card">
          <div className="booking-header">
          <span className={booking.payment_status === 'paid' ? 'status status-paid' : 'status status-pending'}>
            {(booking.payment_status || 'pending').toUpperCase()}
          </span>
            <span className="booking-id">ID #{booking.id}</span>
          </div>
          <h3 className="passenger-name">{booking.passenger_name}</h3>
          <p>{booking.passenger_phone}</p>
          <p>ID: {booking.id_number}</p>
          <p>Boarding: {booking.boarding_point} → Drop-off: {booking.dropoff_point}</p>
          <p>Next of Kin: {booking.next_of_kin_phone}</p>
          <p>Car ID: {booking.bus} | Seats: {booking.seats_booked} | Total: <strong className="green">Ksh {booking.total_amount}</strong></p>
          <p className="booked-date">Booked: {new Date(booking.booking_date).toLocaleString()}</p>

          <div className="steps">
            <div className="step"><div className="step-dot done">1</div><span>Booking Created</span></div>
            <div className="step"><div className={booking.payment_status==='paid' ? 'step-dot done' : 'step-dot current'}>{booking.payment_status==='paid'?'2':'2'}</div><span className={booking.payment_status!=='paid' ? 'bold' : ''}>Payment {booking.payment_status==='paid'?'Done':'Pending'}</span></div>
            <div className="step"><div className={booking.payment_status==='paid' ? 'step-dot done' : 'step-dot todo'}>3</div><span className={booking.payment_status==='paid' ? '' : 'muted'}>Ticket Ready</span></div>
          </div>

            {booking.payment_status !== 'paid' && mpesaStep !== 'paying' && (
              <button onClick={payNow} className="btn-mpesa">Pay Ksh {booking.total_amount} via M-Pesa</button>
            )}

            {mpesaStep === 'paying' && booking.payment_status !== 'paid' && (
              <div className="paying-box">STK Push sent to {booking.passenger_phone}<br/>Enter PIN...<br/>Waiting...</div>
            )}

            {booking.payment_status === 'paid' && (
              <div className="ticket-box">
                <div className="big-emoji">🎫 TICKET CONFIRMED</div>
                <p>M-Pesa Code: <strong>{booking.mpesa_code}</strong></p>
                <p className="ticket-note">Show this at boarding!</p>
                <div className="ticket-link"><strong>Share Link:</strong><br/>{window.location.href}</div>
              </div>
            )}

            {booking.payment_status === 'failed' && (
              <div className="paying-box" style={{background: '#fee2e2', color: '#b91c1c'}}>
                ❌ Payment Failed / Cancelled<br/>Wrong PIN or you cancelled.<br/>Please try Pay again.
              </div>
            )}
          <button onClick={()=>{setBooking(null); setBookingId('')}} className="btn-track-another">Track Another</button>
        </div>
      )}
    </div>
  )
}

export default function App(){
  return <BrowserRouter><Routes><Route path="/" element={<Home/>}/><Route path="/track" element={<TrackPage/>}/><Route path="/track/:id" element={<TrackPage/>}/></Routes></BrowserRouter>
}