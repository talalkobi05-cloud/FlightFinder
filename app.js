const params = new URLSearchParams(window.location.search);
const origin = params.get('from') || 'TLV';
const dest = params.get('to') || 'TYO';
const date = params.get('date') || '2026-12-20';
const initialBag = params.get('bag') === 'yes';

// Simulated API Response (Replace this function with a fetch() to Travelpayouts / Kiwi / SerpApi)
function getFlightData(from, to, travelDate) {
  return [
    {
      id: 1,
      airline: "Wizz Air / Budget Combo",
      provider: "Kiwi.com",
      departTime: "06:15",
      arriveTime: "23:40",
      durationMins: 1045,
      basePrice: 310,
      baggageFee: 95,
      legs: [
        { from: from, to: "AUH", flightNo: "W6 1204", layover: "3h 20m in Abu Dhabi (AUH) - Self-transfer" },
        { from: "AUH", to: to, flightNo: "EY 878", layover: null }
      ],
      bookingUrl: `https://www.skyscanner.net/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${travelDate.replace(/-/g, '').slice(2)}/`
    },
    {
      id: 2,
      airline: "Ethiopian Airlines",
      provider: "Trip.com",
      departTime: "00:45",
      arriveTime: "20:15",
      durationMins: 1170,
      basePrice: 480,
      baggageFee: 0, // Included in base fare
      legs: [
        { from: from, to: "ADD", flightNo: "ET 405", layover: "2h 15m in Addis Ababa (ADD) - Checked bag transfers automatically" },
        { from: "ADD", to: to, flightNo: "ET 672", layover: null }
      ],
      bookingUrl: `https://www.trip.com/flights/${from}-to-${to}/tickets-${from}-${to}?ddate=${travelDate}`
    },
    {
      id: 3,
      airline: "El Al",
      provider: "Airline Direct",
      departTime: "22:30",
      arriveTime: "15:55 (+1)",
      durationMins: 685,
      basePrice: 740,
      baggageFee: 70,
      legs: [
        { from: from, to: to, flightNo: "LY 91", layover: null }
      ],
      bookingUrl: `https://www.google.com/travel/flights?q=Flights%20to%20${to}%20from%20${from}%20on%20${travelDate}`
    }
  ];
}

// Render Flights Page
if (document.getElementById('flightResults')) {
  const bagToggle = document.getElementById('baggageToggle');
  const stopsFilter = document.getElementById('stopsFilter');
  const sortFilter = document.getElementById('sortFilter');
  bagToggle.checked = initialBag;

  function renderFlights() {
    const includeBag = bagToggle.checked;
    const maxStops = stopsFilter.value;
    const sortBy = sortFilter.value;

    let flights = getFlightData(origin, dest, date).map(f => ({
      ...f,
      totalPrice: includeBag ? f.basePrice + f.baggageFee : f.basePrice,
      stopsCount: f.legs.length - 1
    }));

    if (maxStops !== 'all') {
      flights = flights.filter(f => f.stopsCount <= parseInt(maxStops));
    }

    flights.sort((a, b) => sortBy === 'price' ? a.totalPrice - b.totalPrice : a.durationMins - b.durationMins);

    const container = document.getElementById('flightResults');
    container.innerHTML = flights.map(f => {
      const connectionHtml = f.legs.map(leg => `
        <div>✈️ <strong>${leg.from} → ${leg.to}</strong> (${leg.flightNo})
        ${leg.layover ? `<br><span style="color:#d93025;">⏱ Layover: ${leg.layover}</span>` : ''}</div>
      `).join('');

      const bagStatus = includeBag
        ? (f.baggageFee === 0 ? "Checked bag included in fare" : `Includes +$${f.baggageFee} luggage fee`)
        : "Carry-on only";

      return `
        <div class="result-card">
          <div class="route-info">
            <span class="airline-tag">${f.airline} • Via ${f.provider}</span>
            <div class="times">${f.departTime} — ${f.arriveTime} (${Math.floor(f.durationMins/60)}h ${f.durationMins%60}m)</div>
            <span class="badge">${f.stopsCount === 0 ? 'Direct Flight' : f.stopsCount + ' Connection(s)'}</span>
            <div class="connections">${connectionHtml}</div>
          </div>
          <div class="price-box">
            <div class="price">$${f.totalPrice}</div>
            <div class="price-sub">${bagStatus}</div>
            <a href="${f.bookingUrl}" target="_blank" rel="noopener" class="deal-btn">Go to ${f.provider} ↗</a>
          </div>
        </div>
      `;
    }).join('');
  }

  bagToggle.addEventListener('change', renderFlights);
  stopsFilter.addEventListener('change', renderFlights);
  sortFilter.addEventListener('change', renderFlights);
  renderFlights();
}

// Render Hotels Page
if (document.getElementById('hotelResults')) {
  document.getElementById('hotelHeader').innerText = `Best Hotel Deals in ${dest} (${date})`;
  const hotels = [
    {
      name: "Central Station Boutique Hotel",
      rating: "8.9 Fabulous",
      pricePerNight: 92,
      provider: "Booking.com",
      url: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(dest)}&checkin=${date}`
    },
    {
      name: "Metro Grand Plaza",
      rating: "8.5 Very Good",
      pricePerNight: 84,
      provider: "Trip.com",
      url: `https://www.trip.com/hotels/list?cityName=${encodeURIComponent(dest)}&checkin=${date}`
    }
  ];

  document.getElementById('hotelResults').innerHTML = hotels.map(h => `
    <div class="result-card">
      <div class="route-info">
        <span class="airline-tag">${h.rating} • Best rate on ${h.provider}</span>
        <div class="times">${h.name}</div>
        <div style="color:var(--muted); font-size:0.9rem;">Free cancellation • Instant confirmation</div>
      </div>
      <div class="price-box">
        <div class="price">$${h.pricePerNight}</div>
        <div class="price-sub">per night (taxes included)</div>
        <a href="${h.url}" target="_blank" rel="noopener" class="deal-btn">Book on ${h.provider} ↗</a>
      </div>
    </div>
  `).join('');
}
