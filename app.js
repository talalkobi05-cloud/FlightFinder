const IS_GITHUB_PAGES = window.location.hostname.endsWith("github.io");
const USE_LIVE_API = true;
const GITHUB_PAGES_API_BASE = "https://YOUR-DEPLOYED-BACKEND-URL.com";
const LOCAL_API_BASE = "http://127.0.0.1:5000";
const API_BASE = IS_GITHUB_PAGES ? GITHUB_PAGES_API_BASE : LOCAL_API_BASE;

const hasValidApiBase = () => {
  if (!API_BASE) return false;
  if (IS_GITHUB_PAGES && API_BASE.includes("YOUR-DEPLOYED-BACKEND-URL.com")) return false;
  return true;
};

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

// ==========================================
// FLIGHTS PAGE LOGIC
// ==========================================
window._currentFlights = [];

async function fetchExactBooking(flightIndex, btnEl) {
  const flight = window._currentFlights[flightIndex];
  if (!flight) return;

  if (!USE_LIVE_API || !hasValidApiBase()) {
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
      if (bestOffer.url) window.open(bestOffer.url, "_blank", "noopener");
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
  const routeTitleEl = document.getElementById('routeTitle');
  if (routeTitleEl) routeTitleEl.innerText = `${origin} → ${dest} (${date})`;
  const bagToggle = document.getElementById('baggageToggle');
  const sortFilter = document.getElementById('sortFilter');
  const airlineContainer = document.getElementById('airlineCheckboxes');
  if (bagToggle) bagToggle.checked = initialBag;

  let rawFlights = [];

  async function initFlights() {
    const container = document.getElementById('flightResults');

    if (!USE_LIVE_API || !hasValidApiBase()) {
      container.innerHTML = `<div class="result-card">Live flight search requires a deployed backend URL in GITHUB_PAGES_API_BASE on GitHub Pages, or server.py running locally at ${LOCAL_API_BASE}.</div>`;
      return;
    }

    container.innerHTML = `<div class="result-card">Fetching live airline fares & direct checkout links...</div>`;
    try {
      const res = await fetch(`${API_BASE}/api/flights?from=${origin}&to=${dest}&date=${date}`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data)) {
        container.innerHTML = `<div class="result-card">Flight lookup error: ${data?.error || `HTTP ${res.status}`}</div>`;
        return;
      }
      rawFlights = data;
    } catch (e) {
      container.innerHTML = `<div class="result-card">Could not reach backend at ${API_BASE} (${e.message}).</div>`;
      return;
    }

    const uniqueAirlines = [...new Set(rawFlights.map(f => f.carrierGroup).filter(Boolean))];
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

      const bagStatus = includeBag
        ? (f.baggageFee === 0 ? "23kg checked bag included" : `Includes +$${f.baggageFee} checked bag`)
        : "No checked bag";

      return `
        <div class="result-card">
          <div class="route-info">
            <span class="airline-tag">${f.airline} • Live Verified Price</span>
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

  if (!USE_LIVE_API || !hasValidApiBase() || !hotel.property_token) {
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
      if (best.url) window.open(best.url, "_blank", "noopener");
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

    const container = document.getElementById('hotelResults');

    if (!USE_LIVE_API || !hasValidApiBase()) {
      rawHotels = [];
      container.innerHTML = `<div class="result-card">Live hotel search requires a deployed backend URL in GITHUB_PAGES_API_BASE on GitHub Pages, or server.py running locally at ${LOCAL_API_BASE}.</div>`;
      return;
    }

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
      container.innerHTML = `<div class="result-card">Could not reach backend at ${API_BASE} (${err.message}). Check that the backend is running and CORS is enabled.</div>`;
      return;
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
      return `
        <div class="result-card">
          <div class="route-info">
            <span class="airline-tag">${h.ratingText} • Live Verified Rate</span>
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

  loadHotels();
}
