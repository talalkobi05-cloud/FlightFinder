const USE_LIVE_API = true; // Set to false to use offline demo data without spending API credits
const API_BASE = "http://127.0.0.1:5000";

const params = new URLSearchParams(window.location.search);
const origin = (params.get('from') || 'TLV').toUpperCase();
const dest = (params.get('to') || 'TYO').toUpperCase();
const date = params.get('date') || '2026-12-20';
const initialBag = params.get('bag') === 'yes';

// Map IATA codes to readable city names for hotel searches
const CITY_MAP = {
  TLV: "Tel Aviv", TYO: "Tokyo", NRT: "Tokyo", HND: "Tokyo",
  KIX: "Osaka", CTS: "Sapporo", VIE: "Vienna", PRG: "Prague",
  FCO: "Rome", NAP: "Naples", LHR: "London", LTN: "London",
  CDG: "Paris", JFK: "New York", DXB: "Dubai", AUH: "Abu Dhabi",
  BKK: "Bangkok", MNL: "Manila", ICN: "Seoul"
};

// Shared slide-out drawer helper (changes apply only when Apply Filters or Reset is clicked)
function setupDrawer(onApply, onReset) {
  const drawer = document.getElementById('filterDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const openBtn = document.getElementById('openFilterBtn');
  const closeBtn = document.getElementById('closeFilterBtn');
  const applyBtn = document.getElementById('applyFiltersBtn');
  const resetBtn = document.getElementById('resetFiltersBtn');

  if (!drawer || !openBtn) return;

  const openDrawer = () => {
    drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
  };
  const closeDrawer = () => {
    drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
  };

  openBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      onApply();
      closeDrawer();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      onReset();
      onApply();
      closeDrawer();
    });
  }
}

// Demo / Fallback Flight Data
function getDemoFlights(from, to, travelDate) {
  return [
    {
      id: 1,
      airline: "Wizz Air + Etihad (Separate Tickets)",
      carrierGroup: "Wizz Air",
      provider: "Wizz Air Direct",
      departTime: "06:15",
      arriveTime: "23:40",
      durationMins: 1045,
      basePrice: 310,
      baggageFee: 95,
      cabinBag: "backpack",
      cabinNote: "1 small backpack only (40×30×20cm) on Wizz Air leg",
      legs: [
        { from: from, to: "AUH", flightNo: "W6 1204", layover: "3h 20m in Abu Dhabi (AUH) • Self-transfer" },
        { from: "AUH", to: to, flightNo: "EY 878", layover: null }
      ],
      booking_token: "",
      bookingUrl: `https://wizzair.com/#/booking/select-flight/${from}/AUH/${travelDate}/null/1/0/0/null`
    },
    {
      id: 2,
      airline: "LOT Polish Airlines",
      carrierGroup: "LOT Polish",
      provider: "LOT.com Direct",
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
      booking_token: "",
      bookingUrl: `https://www.lot.com/il/en`
    },
    {
      id: 3,
      airline: "Ethiopian Airlines",
      carrierGroup: "Ethiopian Airlines",
      provider: "EthiopianAirlines.com",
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
      booking_token: "",
      bookingUrl: `https://www.ethiopianairlines.com/`
    },
    {
      id: 4,
      airline: "Cathay Pacific",
      carrierGroup: "Cathay Pacific",
      provider: "CathayPacific.com",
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
      booking_token: "",
      bookingUrl: `https://www.cathaypacific.com/`
    },
    {
      id: 5,
      airline: "Emirates",
      carrierGroup: "Emirates",
      provider: "Emirates.com",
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
      booking_token: "",
      bookingUrl: `https://www.emirates.com/`
    },
    {
      id: 6,
      airline: "El Al (Direct)",
      carrierGroup: "El Al",
      provider: "ElAl.com Direct",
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
      booking_token: "",
      bookingUrl: `https://www.elal.com/`
    }
  ];
}

// ==========================================
// FLIGHTS PAGE LOGIC
// ==========================================
window._currentFlights = [];

async function fetchExactBooking(flightIndex, btnEl) {
  const flight = window._currentFlights[flightIndex];
  if (!flight) return;

  if (!USE_LIVE_API || (!flight.booking_token && (!flight.legs || flight.legs.length === 0))) {
    if (flight.bookingUrl) window.open(flight.bookingUrl, "_blank", "noopener");
    return;
  }

  const originalText = btnEl.innerText;
  btnEl.innerText = "Loading exact flight...";
  btnEl.disabled = true;

  try {
    const query = new URLSearchParams({
      from: origin,
      to: dest,
      date: date,
      booking_token: flight.booking_token || "",
      legs: JSON.stringify(flight.legs || [])
    });

    const res = await fetch(`${API_BASE}/api/flight-booking?${query.toString()}`);
    const data = await res.json();

    if (data.options && data.options.length > 0) {
      const bestOffer = data.options[0];
      if (bestOffer.price) {
        const priceEl = document.getElementById(`price-${flightIndex}`);
        if (priceEl) priceEl.innerText = `$${bestOffer.price}`;
      }
      window.open(bestOffer.url, "_blank", "noopener");
    } else if (data.fallback_url) {
      window.open(data.fallback_url, "_blank", "noopener");
    } else if (flight.bookingUrl) {
      window.open(flight.bookingUrl, "_blank", "noopener");
    }
  } catch (err) {
    if (flight.bookingUrl) window.open(flight.bookingUrl, "_blank", "noopener");
  } finally {
    btnEl.innerText = originalText;
    btnEl.disabled = false;
  }
}

if (document.getElementById('flightResults')) {
  document.getElementById('routeTitle').innerText = `${origin} → ${dest} (${date})`;
  const bagToggle = document.getElementById('baggageToggle');
  const sortFilter = document.getElementById('sortFilter');
  const airlineContainer = document.getElementById('airlineCheckboxes');
  if (bagToggle) bagToggle.checked = initialBag;

  let rawFlights = [];

  async function initFlights() {
    if (USE_LIVE_API) {
      document.getElementById('flightResults').innerHTML = `<div class="result-card">Fetching live airline fares & direct checkout links...</div>`;
      try {
        const res = await fetch(`${API_BASE}/api/flights?from=${origin}&to=${dest}&date=${date}`);
        const data = await res.json();
        rawFlights = Array.isArray(data) ? data : [];
      } catch (e) {
        rawFlights = getDemoFlights(origin, dest, date);
      }
    } else {
      rawFlights = getDemoFlights(origin, dest, date);
    }

    const uniqueAirlines = [...new Set(rawFlights.map(f => f.carrierGroup))];
    if (airlineContainer) {
      airlineContainer.innerHTML = uniqueAirlines.map(airline => `
        <label class="check-row">
          <input type="checkbox" class="airline-cb" value="${airline}" checked>
          ${airline}
        </label>
      `).join('');
    }

    renderFlights();
  }

  function renderFlights() {
    const includeBag = bagToggle ? bagToggle.checked : false;
    const cabinEl = document.querySelector('input[name="cabinFilter"]:checked');
    const layoverEl = document.querySelector('input[name="layoverFilter"]:checked');
    const cabinChoice = cabinEl ? cabinEl.value : 'all';
    const layoverChoice = layoverEl ? layoverEl.value : 'all';
    const sortBy = sortFilter ? sortFilter.value : 'price';
    const allAirlineCbs = document.querySelectorAll('.airline-cb');
    const checkedAirlines = allAirlineCbs.length > 0
      ? [...document.querySelectorAll('.airline-cb:checked')].map(cb => cb.value)
      : null;

    let flights = rawFlights.map(f => ({
      ...f,
      totalPrice: includeBag ? f.basePrice + (f.baggageFee || 0) : f.basePrice,
      stopsCount: (f.legs ? f.legs.length : 1) - 1
    }));

    if (layoverChoice === 'no') flights = flights.filter(f => f.stopsCount === 0);
    if (layoverChoice === 'yes') flights = flights.filter(f => f.stopsCount > 0);
    if (cabinChoice !== 'all') flights = flights.filter(f => f.cabinBag === cabinChoice);
    if (checkedAirlines) flights = flights.filter(f => checkedAirlines.includes(f.carrierGroup));

    flights.sort((a, b) => sortBy === 'price' ? a.totalPrice - b.totalPrice : a.durationMins - b.durationMins);
    window._currentFlights = flights;

    const countEl = document.getElementById('resultCount');
    if (countEl) countEl.innerText = `(${flights.length} options)`;
    const container = document.getElementById('flightResults');

    if (flights.length === 0) {
      container.innerHTML = `<div class="result-card">No flights match your selected filters.</div>`;
      return;
    }

    container.innerHTML = flights.map((f, idx) => {
      const connectionHtml = (f.legs || []).map(leg => `
        <div>✈️ <strong>${leg.from} → ${leg.to}</strong> (${leg.flightNo})
        ${leg.layover ? `<br><span style="color:#d93025;">⏱ Layover: ${leg.layover}</span>` : ''}</div>
      `).join('');

      const layoverBadge = f.stopsCount === 0
        ? `<span class="badge badge-direct">Direct (No Layover)</span>`
        : `<span class="badge badge-layover">${f.stopsCount} Layover${f.stopsCount > 1 ? 's' : ''}</span>`;

      const cabinBadge = f.cabinBag === 'trolley'
        ? `<span class="badge badge-trolley">🧳 Carry-on Trolley Included</span>`
        : `<span class="badge badge-backpack">🎒 Personal Backpack Only</span>`;

      const modeTag = USE_LIVE_API ? "Live Verified Price" : "Demo Estimate";
      const bagStatus = includeBag
        ? (f.baggageFee === 0 ? "23kg checked bag included" : `Includes +$${f.baggageFee} checked bag`)
        : "No checked bag";

      return `
        <div class="result-card">
          <div class="route-info">
            <span class="airline-tag">${f.airline} • ${modeTag}</span>
            <div class="times">${f.departTime} — ${f.arriveTime} (${Math.floor(f.durationMins / 60)}h ${f.durationMins % 60}m)</div>
            <div class="badges-row">${layoverBadge} ${cabinBadge}</div>
            <div style="font-size:0.82rem; color:var(--muted); margin-top:0.4rem;">${f.cabinNote || ''}</div>
            <div class="connections">${connectionHtml}</div>
          </div>
          <div class="price-box">
            <div class="price" id="price-${idx}">$${f.totalPrice}</div>
            <div class="price-sub">${bagStatus}</div>
            <button type="button" onclick="fetchExactBooking(${idx}, this)" class="deal-btn" style="border:none; cursor:pointer;">
              Book Specific Flight ↗
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  setupDrawer(renderFlights, () => {
    if (bagToggle) bagToggle.checked = false;
    const cabinAll = document.querySelector('input[name="cabinFilter"][value="all"]');
    const layoverAll = document.querySelector('input[name="layoverFilter"][value="all"]');
    if (cabinAll) cabinAll.checked = true;
    if (layoverAll) layoverAll.checked = true;
    document.querySelectorAll('.airline-cb').forEach(cb => { cb.checked = true; });
  });

  if (sortFilter) sortFilter.addEventListener('change', renderFlights);
  initFlights();
}

// ==========================================
// HOTELS PAGE LOGIC
// ==========================================
window._currentHotels = [];

async function fetchExactHotel(hotelIndex, btnEl) {
  const hotel = window._currentHotels[hotelIndex];
  if (!hotel) return;

  if (!USE_LIVE_API || !hotel.property_token) {
    if (hotel.url) window.open(hotel.url, "_blank", "noopener");
    return;
  }

  const originalText = btnEl.innerText;
  btnEl.innerText = "Loading room offer...";
  btnEl.disabled = true;

  try {
    const query = new URLSearchParams({
      property_token: hotel.property_token,
      checkin: document.getElementById('checkinDate')?.value || date,
      checkout: document.getElementById('checkoutDate')?.value || '',
      adults: document.getElementById('guestCount')?.value || '2'
    });

    const res = await fetch(`${API_BASE}/api/hotel-offers?${query.toString()}`);
    const data = await res.json();

    if (data.offers && data.offers.length > 0) {
      const best = data.offers[0];
      if (best.price) {
        const priceEl = document.getElementById(`hotel-price-${hotelIndex}`);
        if (priceEl) {
          priceEl.innerHTML = `$${best.price} <span style="font-size:0.85rem; font-weight:500; color:var(--muted);">/ night</span>`;
        }
      }
      window.open(best.url, "_blank", "noopener");
    } else if (data.property_link) {
      window.open(data.property_link, "_blank", "noopener");
    } else if (hotel.url) {
      window.open(hotel.url, "_blank", "noopener");
    }
  } catch (err) {
    if (hotel.url) window.open(hotel.url, "_blank", "noopener");
  } finally {
    btnEl.innerText = originalText;
    btnEl.disabled = false;
  }
}

if (document.getElementById('hotelResults')) {
  const resolvedCity = CITY_MAP[dest] || dest;
  const defaultOut = new Date(date);
  defaultOut.setDate(defaultOut.getDate() + 3);
  const outDateStr = params.get('checkout') || defaultOut.toISOString().split('T')[0];

  const cityInput = document.getElementById('hotelCity');
  const checkinInput = document.getElementById('checkinDate');
  const checkoutInput = document.getElementById('checkoutDate');
  const guestSelect = document.getElementById('guestCount');

  if (cityInput) cityInput.value = resolvedCity;
  if (checkinInput) checkinInput.value = date;
  if (checkoutInput) checkoutInput.value = outDateStr;

  function getNightsCount(d1, d2) {
    const diff = (new Date(d2) - new Date(d1)) / (1000 * 60 * 60 * 24);
    return diff > 0 ? Math.round(diff) : 1;
  }

  function getDemoHotels(city, checkin, checkout, guests) {
    const q = encodeURIComponent(city);
    return [
      {
        name: `${city} Central Station Boutique Hotel`,
        neighborhood: "City Center • 250m from Main Station",
        rating: 8.9,
        ratingText: "8.9 Fabulous",
        pricePerNight: 94,
        freeCancel: true,
        breakfast: false,
        provider: "Booking.com",
        property_token: "",
        url: `https://www.booking.com/searchresults.html?ss=${q}&checkin=${checkin}&checkout=${checkout}&group_adults=${guests}`
      },
      {
        name: `Grand ${city} Metro Plaza`,
        neighborhood: "Downtown District • Easy Transit Access",
        rating: 8.6,
        ratingText: "8.6 Very Good",
        pricePerNight: 82,
        freeCancel: true,
        breakfast: true,
        provider: "Trip.com",
        property_token: "",
        url: `https://www.trip.com/hotels/list?cityName=${q}&checkin=${checkin}&checkout=${checkout}&adult=${guests}`
      },
      {
        name: `Urban Capsule & Studio Inn ${city}`,
        neighborhood: "Old Town • Budget Friendly",
        rating: 8.1,
        ratingText: "8.1 Very Good",
        pricePerNight: 58,
        freeCancel: false,
        breakfast: false,
        provider: "Agoda.com",
        property_token: "",
        url: `https://www.agoda.com/search?city=${q}&checkIn=${checkin}&checkOut=${checkout}&adults=${guests}`
      },
      {
        name: `The Imperial ${city} Suites`,
        neighborhood: "Historic Quarter • Panorama View",
        rating: 9.3,
        ratingText: "9.3 Superb",
        pricePerNight: 148,
        freeCancel: true,
        breakfast: true,
        provider: "Hotels.com",
        property_token: "",
        url: `https://www.hotels.com/Hotel-Search?destination=${q}&startDate=${checkin}&endDate=${checkout}&adults=${guests}`
      }
    ];
  }

  let rawHotels = [];

  async function loadHotels() {
    const city = (cityInput ? cityInput.value.trim() : '') || resolvedCity;
    const checkin = (checkinInput && checkinInput.value) ? checkinInput.value : date;
    const checkout = (checkoutInput && checkoutInput.value) ? checkoutInput.value : outDateStr;
    const guests = guestSelect ? guestSelect.value : '2';
    const nights = getNightsCount(checkin, checkout);

    const headerEl = document.getElementById('hotelHeader');
    if (headerEl) {
      headerEl.innerText = `Hotels in ${city} (${nights} night${nights > 1 ? 's' : ''})`;
    }

    if (USE_LIVE_API) {
      document.getElementById('hotelResults').innerHTML = `<div class="result-card">Searching live hotel rates...</div>`;
      try {
        const res = await fetch(`${API_BASE}/api/hotels?city=${encodeURIComponent(city)}&checkin=${checkin}&checkout=${checkout}&adults=${guests}`);
        const data = await res.json();
        rawHotels = Array.isArray(data) ? data : [];
      } catch (e) {
        rawHotels = getDemoHotels(city, checkin, checkout, guests);
      }
    } else {
      rawHotels = getDemoHotels(city, checkin, checkout, guests);
    }

    const providers = [...new Set(rawHotels.map(h => h.provider))];
    const provContainer = document.getElementById('hotelProviderCheckboxes');
    if (provContainer) {
      provContainer.innerHTML = providers.map(p => `
        <label class="check-row">
          <input type="checkbox" class="hotel-prov-cb" value="${p}" checked>
          ${p}
        </label>
      `).join('');
    }

    renderHotels();
  }

  function renderHotels() {
    const checkinVal = (checkinInput && checkinInput.value) ? checkinInput.value : date;
    const checkoutVal = (checkoutInput && checkoutInput.value) ? checkoutInput.value : outDateStr;
    const nights = getNightsCount(checkinVal, checkoutVal);

    const cancelEl = document.getElementById('freeCancelToggle');
    const breakfastEl = document.getElementById('breakfastToggle');
    const ratingEl = document.querySelector('input[name="ratingFilter"]:checked');
    const sortEl = document.getElementById('hotelSortFilter');

    const onlyCancel = cancelEl ? cancelEl.checked : false;
    const onlyBreakfast = breakfastEl ? breakfastEl.checked : false;
    const minRating = ratingEl ? parseFloat(ratingEl.value) : 0;
    const sortBy = sortEl ? sortEl.value : 'price';
    const allProvCbs = document.querySelectorAll('.hotel-prov-cb');
    const checkedProviders = allProvCbs.length > 0
      ? [...document.querySelectorAll('.hotel-prov-cb:checked')].map(cb => cb.value)
      : null;

    let list = rawHotels.filter(h => {
      if (onlyCancel && !h.freeCancel) return false;
      if (onlyBreakfast && !h.breakfast) return false;
      if (h.rating < minRating) return false;
      if (checkedProviders && !checkedProviders.includes(h.provider)) return false;
      return true;
    });

    list.sort((a, b) => sortBy === 'price' ? a.pricePerNight - b.pricePerNight : b.rating - a.rating);
    window._currentHotels = list;

    const countEl = document.getElementById('hotelCount');
    if (countEl) countEl.innerText = `(${list.length} properties)`;
    const container = document.getElementById('hotelResults');

    if (list.length === 0) {
      container.innerHTML = `<div class="result-card">No hotels match your current filters.</div>`;
      return;
    }

    container.innerHTML = list.map((h, idx) => {
      const totalStay = h.pricePerNight * nights;
      const modeTag = USE_LIVE_API ? "Live Verified Rate" : "Demo Estimate";
      return `
        <div class="result-card">
          <div class="route-info">
            <span class="airline-tag">${h.ratingText} • ${modeTag}</span>
            <div class="times">${h.name}</div>
            <div style="color:var(--muted); font-size:0.88rem; margin-bottom:0.4rem;">📍 ${h.neighborhood}</div>
            <div class="badges-row">
              ${h.freeCancel ? `<span class="badge badge-direct">✓ Free Cancellation</span>` : `<span class="badge badge-backpack">Non-refundable</span>`}
              ${h.breakfast ? `<span class="badge badge-trolley">☕ Breakfast Included</span>` : ``}
            </div>
          </div>
          <div class="price-box">
            <div class="price" id="hotel-price-${idx}">$${h.pricePerNight} <span style="font-size:0.85rem; font-weight:500; color:var(--muted);">/ night</span></div>
            <div class="price-sub">$${totalStay} total for ${nights} night${nights > 1 ? 's' : ''}</div>
            <button type="button" onclick="fetchExactHotel(${idx}, this)" class="deal-btn" style="border:none; cursor:pointer;">
              Book Specific Hotel ↗
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  setupDrawer(renderHotels, () => {
    const cancelEl = document.getElementById('freeCancelToggle');
    const breakfastEl = document.getElementById('breakfastToggle');
    const ratingAny = document.querySelector('input[name="ratingFilter"][value="0"]');
    if (cancelEl) cancelEl.checked = false;
    if (breakfastEl) breakfastEl.checked = false;
    if (ratingAny) ratingAny.checked = true;
    document.querySelectorAll('.hotel-prov-cb').forEach(cb => { cb.checked = true; });
  });

  const quickForm = document.getElementById('hotelQuickForm');
  if (quickForm) {
    quickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      loadHotels();
    });
  }
  const hotelSortEl = document.getElementById('hotelSortFilter');
  if (hotelSortEl) hotelSortEl.addEventListener('change', renderHotels);
async function loadHotels() {
    const city = (cityInput ? cityInput.value.trim() : '') || resolvedCity;
    const checkin = (checkinInput && checkinInput.value) ? checkinInput.value : date;
    const checkout = (checkoutInput && checkoutInput.value) ? checkoutInput.value : outDateStr;
    const guests = guestSelect ? guestSelect.value : '2';
    const nights = getNightsCount(checkin, checkout);

    const headerEl = document.getElementById('hotelHeader');
    if (headerEl) {
      headerEl.innerText = `Hotels in ${city} (${nights} night${nights > 1 ? 's' : ''})`;
    }

    const container = document.getElementById('hotelResults');

    if (!USE_LIVE_API) {
      rawHotels = getDemoHotels(city, checkin, checkout, guests);
    } else {
      container.innerHTML = `<div class="result-card">Querying live rates for ${city} (${checkin} → ${checkout})...</div>`;
      try {
        const res = await fetch(
          `${API_BASE}/api/hotels?city=${encodeURIComponent(city)}&checkin=${checkin}&checkout=${checkout}&adults=${guests}`
        );
        const data = await res.json();

        if (!res.ok || !Array.isArray(data)) {
          rawHotels = [];
          container.innerHTML = `<div class="result-card">Live hotel lookup failed: ${data?.error || `HTTP ${res.status}`}</div>`;
          return;
        }
        rawHotels = data;
      } catch (err) {
        rawHotels = [];
        container.innerHTML = `<div class="result-card">Could not reach backend at ${API_BASE} (${err.message}). Check that server.py is running.</div>`;
        return;
      }
    }

    const providers = [...new Set(rawHotels.map(h => h.provider).filter(Boolean))];
    const provContainer = document.getElementById('hotelProviderCheckboxes');
    if (provContainer) {
      provContainer.innerHTML = providers.map(p => `
        <label class="check-row">
          <input type="checkbox" class="hotel-prov-cb" value="${p}" checked>
          ${p}
        </label>
      `).join('');
    }

    renderHotels();
  }
}
