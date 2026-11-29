const params = new URLSearchParams(window.location.search);
const origin = params.get('from') || 'TLV';
const dest = params.get('to') || 'TYO';
const date = params.get('date') || '2026-12-20';
const initialBag = params.get('bag') === 'yes';

// Expanded Flight Dataset (Ready to swap with Travelpayouts / Kiwi / SerpApi fetch)
function getFlightData(from, to, travelDate) {
  const skyDate = travelDate.replace(/-/g, '').slice(2);
  return [
    {
      id: 1,
      airline: "Wizz Air + Etihad (Self-Transfer)",
      carrierGroup: "Wizz Air",
      provider: "Kiwi.com",
      departTime: "06:15",
      arriveTime: "23:40",
      durationMins: 1045,
      basePrice: 310,
      baggageFee: 95,
      cabinBag: "backpack", // "backpack" or "trolley"
      cabinNote: "1 small backpack only (40×30×20cm) on Leg 1",
      legs: [
        { from: from, to: "AUH", flightNo: "W6 1204", layover: "3h 20m in Abu Dhabi (AUH) • Self-transfer (re-check bags)" },
        { from: "AUH", to: to, flightNo: "EY 878", layover: null }
      ],
      bookingUrl: `https://www.skyscanner.net/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${skyDate}/`
    },
    {
      id: 2,
      airline: "Wizz Air + AirAsia X",
      carrierGroup: "Wizz Air",
      provider: "Kiwi.com",
      departTime: "08:50",
      arriveTime: "09:15 (+1)",
      durationMins: 1465,
      basePrice: 335,
      baggageFee: 110,
      cabinBag: "backpack",
      cabinNote: "Personal backpack only (overhead trolley costs extra)",
      legs: [
        { from: from, to: "BUD", flightNo: "W6 2328", layover: "2h 45m in Budapest (BUD)" },
        { from: "BUD", to: "KUL", flightNo: "D7 301", layover: "4h 10m in Kuala Lumpur (KUL)" },
        { from: "KUL", to: to, flightNo: "D7 522", layover: null }
      ],
      bookingUrl: `https://www.skyscanner.net/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${skyDate}/`
    },
    {
      id: 3,
      airline: "LOT Polish Airlines",
      carrierGroup: "LOT Polish",
      provider: "Trip.com",
      departTime: "05:10",
      arriveTime: "07:20 (+1)",
      durationMins: 1150,
      basePrice: 455,
      baggageFee: 65,
      cabinBag: "trolley",
      cabinNote: "Includes 8kg carry-on trolley + 1 personal item",
      legs: [
        { from: from, to: "WAW", flightNo: "LO 152", layover: "2h 55m in Warsaw (WAW) • Protected connection" },
        { from: "WAW", to: to, flightNo: "LO 79", layover: null }
      ],
      bookingUrl: `https://www.trip.com/flights/${from}-to-${to}/tickets-${from}-${to}?ddate=${travelDate}`
    },
    {
      id: 4,
      airline: "Ethiopian Airlines",
      carrierGroup: "Ethiopian Airlines",
      provider: "Trip.com",
      departTime: "00:45",
      arriveTime: "20:15",
      durationMins: 1170,
      basePrice: 480,
      baggageFee: 0,
      cabinBag: "trolley",
      cabinNote: "Includes 7kg carry-on trolley + 2×23kg checked bags free",
      legs: [
        { from: from, to: "ADD", flightNo: "ET 405", layover: "2h 15m in Addis Ababa (ADD) • Bags checked through" },
        { from: "ADD", to: to, flightNo: "ET 672", layover: null }
      ],
      bookingUrl: `https://www.trip.com/flights/${from}-to-${to}/tickets-${from}-${to}?ddate=${travelDate}`
    },
    {
      id: 5,
      airline: "Cathay Pacific",
      carrierGroup: "Cathay Pacific",
      provider: "Google Flights",
      departTime: "13:50",
      arriveTime: "14:25 (+1)",
      durationMins: 1055,
      basePrice: 540,
      baggageFee: 0,
      cabinBag: "trolley",
      cabinNote: "Includes 7kg carry-on trolley + 23kg checked bag",
      legs: [
        { from: from, to: "HKG", flightNo: "CX 676", layover: "1h 50m in Hong Kong (HKG) • Protected connection" },
        { from: "HKG", to: to, flightNo: "CX 504", layover: null }
      ],
      bookingUrl: `https://www.google.com/travel/flights?q=Flights%20to%20${to}%20from%20${from}%20on%20${travelDate}`
    },
    {
      id: 6,
      airline: "Emirates",
      carrierGroup: "Emirates",
      provider: "Airline Direct",
      departTime: "18:25",
      arriveTime: "17:35 (+1)",
      durationMins: 970,
      basePrice: 615,
      baggageFee: 0,
      cabinBag: "trolley",
      cabinNote: "Includes 7kg carry-on trolley + 25kg checked bag",
      legs: [
        { from: from, to: "DXB", flightNo: "EK 932", layover: "2h 10m in Dubai (DXB) • Protected connection" },
        { from: "DXB", to: to, flightNo: "EK 318", layover: null }
      ],
      bookingUrl: `https://www.google.com/travel/flights?q=Flights%20to%20${to}%20from%20${from}%20on%20${travelDate}`
    },
    {
      id: 7,
      airline: "El Al (Direct)",
      carrierGroup: "El Al",
      provider: "Airline Direct",
      departTime: "22:30",
      arriveTime: "15:55 (+1)",
      durationMins: 685,
      basePrice: 740,
      baggageFee: 70,
      cabinBag: "trolley",
      cabinNote: "Lite Fare: Includes 8kg carry-on trolley + small backpack",
      legs: [
        { from: from, to: to, flightNo: "LY 91", layover: null }
      ],
      bookingUrl: `https://www.google.com/travel/flights?q=Flights%20to%20${to}%20from%20${from}%20on%20${travelDate}`
    },
    {
      id: 8,
      airline: "ANA / Arkia Express (Direct)",
      carrierGroup: "ANA / Partner",
      provider: "Google Flights",
      departTime: "11:00",
      arriveTime: "04:45 (+1)",
      durationMins: 705,
      basePrice: 790,
      baggageFee: 0,
      cabinBag: "trolley",
      cabinNote: "Includes 10kg carry-on trolley + 23kg checked bag",
      legs: [
        { from: from, to: to, flightNo: "NH 6820", layover: null }
      ],
      bookingUrl: `https://www.google.com/travel/flights?q=Flights%20to%20${to}%20from%20${from}%20on%20${travelDate}`
    }
  ];
}

// Render Flights Page
if (document.getElementById('flightResults')) {
  document.getElementById('routeTitle').innerText = `${origin} → ${dest} (${date})`;

  const rawFlights = getFlightData(origin, dest, date);
  const bagToggle = document.getElementById('baggageToggle');
  const sortFilter = document.getElementById('sortFilter');
  const airlineContainer = document.getElementById('airlineCheckboxes');
  bagToggle.checked = initialBag;

  // Build unique airline checkboxes dynamically
  const uniqueAirlines = [...new Set(rawFlights.map(f => f.carrierGroup))];
  airlineContainer.innerHTML = uniqueAirlines.map(airline => `
    <label class="check-row">
      <input type="checkbox" class="airline-cb" value="${airline}" checked>
      ${airline}
    </label>
  `).join('');

  function renderFlights() {
    const includeBag = bagToggle.checked;
    const cabinChoice = document.querySelector('input[name="cabinFilter"]:checked').value;
    const layoverChoice = document.querySelector('input[name="layoverFilter"]:checked').value;
    const sortBy = sortFilter.value;
    const checkedAirlines = [...document.querySelectorAll('.airline-cb:checked')].map(cb => cb.value);

    let flights = rawFlights.map(f => ({
      ...f,
      totalPrice: includeBag ? f.basePrice + f.baggageFee : f.basePrice,
      stopsCount: f.legs.length - 1
    }));

    // Filter 1: Layovers (Yes / No / All)
    if (layoverChoice === 'no') {
      flights = flights.filter(f => f.stopsCount === 0);
    } else if (layoverChoice === 'yes') {
      flights = flights.filter(f => f.stopsCount > 0);
    }

    // Filter 2: Cabin Bag (Trolley vs Backpack)
    if (cabinChoice !== 'all') {
      flights = flights.filter(f => f.cabinBag === cabinChoice);
    }

    // Filter 3: Selected Airlines
    flights = flights.filter(f => checkedAirlines.includes(f.carrierGroup));

    // Sort
    flights.sort((a, b) => sortBy === 'price' ? a.totalPrice - b.totalPrice : a.durationMins - b.durationMins);

    document.getElementById('resultCount').innerText = `(${flights.length} options found)`;
    const container = document.getElementById('flightResults');

    if (flights.length === 0) {
      container.innerHTML = `<div class="result-card">No flights match your selected filters. Try enabling more airlines or changing layover/baggage options.</div>`;
      return;
    }

    container.innerHTML = flights.map(f => {
      const connectionHtml = f.legs.map(leg => `
        <div>✈️ <strong>${leg.from} → ${leg.to}</strong> (${leg.flightNo})
        ${leg.layover ? `<br><span style="color:#d93025;">⏱ Layover: ${leg.layover}</span>` : ''}</div>
      `).join('');

      const layoverBadge = f.stopsCount === 0
        ? `<span class="badge badge-direct">Direct (No Layover)</span>`
        : `<span class="badge badge-layover">${f.stopsCount} Layover${f.stopsCount > 1 ? 's' : ''}</span>`;

      const cabinBadge = f.cabinBag === 'trolley'
        ? `<span class="badge badge-trolley">🧳 Carry-on Trolley Included</span>`
        : `<span class="badge badge-backpack">🎒 Personal Backpack Only</span>`;

      const bagStatus = includeBag
        ? (f.baggageFee === 0 ? "23kg checked bag included" : `Includes +$${f.baggageFee} checked bag`)
        : "No checked bag";

      return `
        <div class="result-card">
          <div class="route-info">
            <span class="airline-tag">${f.airline} • Via ${f.provider}</span>
            <div class="times">${f.departTime} — ${f.arriveTime} (${Math.floor(f.durationMins/60)}h ${f.durationMins%60}m)</div>
            <div class="badges-row">
              ${layoverBadge}
              ${cabinBadge}
            </div>
            <div style="font-size:0.82rem; color:var(--muted); margin-top:0.4rem;">${f.cabinNote}</div>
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

  // Event listeners for all filters
  bagToggle.addEventListener('change', renderFlights);
  sortFilter.addEventListener('change', renderFlights);
  document.querySelectorAll('input[name="cabinFilter"]').forEach(r => r.addEventListener('change', renderFlights));
  document.querySelectorAll('input[name="layoverFilter"]').forEach(r => r.addEventListener('change', renderFlights));
  document.querySelectorAll('.airline-cb').forEach(cb => cb.addEventListener('change', renderFlights));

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
