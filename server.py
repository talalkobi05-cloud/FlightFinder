import json
import os
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Allows your GitHub Pages site to call http://127.0.0.1:5000

SERPAPI_KEY = os.environ.get(
    "SERPAPI_KEY",
    "18c9397e2101aa367aaad777637482d40ae41bad4d5b6c581aafd49e825016d0",
)


@app.route("/")
def index():
    return jsonify({"status": "ok", "endpoints": ["/api/flights", "/api/flight-booking", "/api/hotels"]})


@app.route("/api/flights")
def live_flights():
    origin = request.args.get("from", "TLV").strip().upper()
    dest = request.args.get("to", "TYO").strip().upper()
    date = request.args.get("date", "2026-12-20").strip()

    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": dest,
        "outbound_date": date,
        "type": "2",  # One-way
        "currency": "USD",
        "hl": "en",
        "api_key": SERPAPI_KEY,
    }

    resp = requests.get("https://serpapi.com/search.json", params=params, timeout=30)
    data = resp.json()

    if "error" in data:
        return jsonify({"error": data["error"]}), 400

    raw_options = data.get("best_flights", []) + data.get("other_flights", [])
    google_flights_url = data.get("search_metadata", {}).get("google_flights_url", "")

    formatted = []
    for idx, opt in enumerate(raw_options):
        flights_list = opt.get("flights", [])
        layovers = opt.get("layovers", [])
        legs = []

        for i, leg in enumerate(flights_list):
            layover_text = None
            if i < len(layovers):
                lv = layovers[i]
                layover_text = f"{lv.get('duration')} mins in {lv.get('name')} ({lv.get('id')})"
            legs.append({
                "from": leg.get("departure_airport", {}).get("id", origin),
                "to": leg.get("arrival_airport", {}).get("id", dest),
                "flightNo": leg.get("flight_number", ""),
                "layover": layover_text,
            })

        first_dep = flights_list[0].get("departure_airport", {}).get("time", "") if flights_list else ""
        last_arr = flights_list[-1].get("arrival_airport", {}).get("time", "") if flights_list else ""
        depart_time = first_dep.split(" ")[-1] if first_dep else "--:--"
        arrive_time = last_arr.split(" ")[-1] if last_arr else "--:--"

        main_airline = flights_list[0].get("airline", "Airline") if flights_list else "Airline"
        token = opt.get("booking_token", "")
        direct_url = (
            f"https://www.google.com/travel/flights/booking?token={token}"
            if token
            else google_flights_url
        )

        is_low_cost = any(k in main_airline.lower() for k in ("wizz", "ryanair", "easyjet", "airasia"))

        formatted.append({
            "id": idx + 1,
            "airline": main_airline,
            "carrierGroup": main_airline,
            "provider": main_airline,
            "departTime": depart_time,
            "arriveTime": arrive_time,
            "durationMins": opt.get("total_duration", 0),
            "basePrice": opt.get("price", 0),
            "baggageFee": 65,
            "cabinBag": "backpack" if is_low_cost else "trolley",
            "cabinNote": "Verify exact cabin and checked bag allowance on airline checkout",
            "legs": legs,
            "booking_token": token,
            "bookingUrl": direct_url,
        })

    return jsonify(formatted)


@app.route("/api/flight-booking")
def flight_booking():
    origin = request.args.get("from", "TLV").strip().upper()
    dest = request.args.get("to", "TYO").strip().upper()
    date = request.args.get("date", "2026-12-20").strip()
    token = request.args.get("booking_token", "").strip()
    legs_raw = request.args.get("legs", "").strip()

    params = {
        "engine": "google_flights",
        "currency": "USD",
        "hl": "en",
        "api_key": SERPAPI_KEY,
    }

    if token:
        params.update({
            "departure_id": origin,
            "arrival_id": dest,
            "outbound_date": date,
            "type": "2",
            "booking_token": token,
        })
    elif legs_raw:
        try:
            segments = json.loads(legs_raw)
        except json.JSONDecodeError:
            return jsonify({"error": "Invalid legs JSON"}), 400

        outbound = [
            {
                "flight_number": seg.get("flightNo", "").replace(" ", ""),
                "departure_id": seg.get("from", origin),
                "arrival_id": seg.get("to", dest),
                "date": date,
            }
            for seg in segments
        ]
        params.update({
            "type": "2",
            "selected_flights_json": json.dumps({"outbound": outbound}),
        })
    else:
        return jsonify({"error": "Missing booking_token and legs"}), 400

    resp = requests.get("https://serpapi.com/search.json", params=params, timeout=30)
    data = resp.json()

    if "error" in data:
        return jsonify({"error": data["error"]}), 400

    options = data.get("booking_options", [])
    parsed_options = []

    for item in options:
        block = item.get("together") or item.get("separate_tickets") or {}
        req_info = block.get("booking_request", {})
        url = req_info.get("url")
        if url:
            parsed_options.append({
                "book_with": block.get("book_with", "Airline / Partner"),
                "price": block.get("price"),
                "baggage_prices": block.get("baggage_prices", []),
                "has_post_data": bool(req_info.get("post_data")),
                "url": url,
            })

    return jsonify({
        "options": parsed_options,
        "fallback_url": data.get("search_metadata", {}).get("google_flights_url", ""),
    })


@app.route("/api/hotels")
def live_hotels():
    city = request.args.get("city", "Tokyo").strip()
    checkin = request.args.get("checkin", "2026-12-20").strip()
    checkout = request.args.get("checkout", "2026-12-23").strip()
    adults = request.args.get("adults", "2").strip()

    params = {
        "engine": "google_hotels",
        "q": f"Hotels in {city}",
        "check_in_date": checkin,
        "check_out_date": checkout,
        "adults": adults,
        "currency": "USD",
        "hl": "en",
        "api_key": SERPAPI_KEY,
    }

    resp = requests.get("https://serpapi.com/search.json", params=params, timeout=30)
    data = resp.json()

    if "error" in data:
        return jsonify({"error": data["error"]}), 400

    properties = data.get("properties", [])
    formatted = []

    for p in properties[:15]:
        rate_info = p.get("rate_per_night", {})
        price_val = rate_info.get("extracted_lowest")
        if not price_val:
            continue

        amenities_text = " ".join(str(a) for a in p.get("amenities", [])).lower()
        raw_rating = p.get("overall_rating")
        rating_val = round(float(raw_rating) * 2, 1) if raw_rating is not None else 8.0

        formatted.append({
            "name": p.get("name", "Hotel"),
            "neighborhood": p.get("description") or city,
            "rating": rating_val,
            "ratingText": f"{rating_val} Guest Score",
            "pricePerNight": price_val,
            "freeCancel": "free cancellation" in amenities_text,
            "breakfast": "breakfast" in amenities_text,
            "provider": "Direct Partner",
            "url": p.get("link") or f"https://www.booking.com/searchresults.html?ss={city}",
        })

    return jsonify(formatted)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)

@app.route("/api/hotels")
def live_hotels():
    city = request.args.get("city", "Tokyo").strip()
    checkin = request.args.get("checkin", "2026-12-20").strip()
    checkout = request.args.get("checkout", "2026-12-23").strip()
    adults = request.args.get("adults", "2").strip()

    params = {
        "engine": "google_hotels",
        "q": f"Hotels in {city}",
        "check_in_date": checkin,
        "check_out_date": checkout,
        "adults": adults,
        "currency": "USD",
        "hl": "en",
        "api_key": SERPAPI_KEY,
    }

    resp = requests.get("https://serpapi.com/search.json", params=params, timeout=30)
    data = resp.json()

    if "error" in data:
        return jsonify({"error": data["error"]}), 400

    properties = data.get("properties", [])
    formatted = []

    for p in properties[:15]:
        rate_info = p.get("rate_per_night", {})
        price_val = rate_info.get("extracted_lowest")
        if not price_val:
            continue

        amenities_text = " ".join(str(a) for a in p.get("amenities", [])).lower()
        raw_rating = p.get("overall_rating")
        rating_val = round(float(raw_rating) * 2, 1) if raw_rating is not None else 8.0

        formatted.append({
            "name": p.get("name", "Hotel"),
            "neighborhood": p.get("description") or city,
            "rating": rating_val,
            "ratingText": f"{rating_val} Guest Score",
            "pricePerNight": price_val,
            "freeCancel": "free cancellation" in amenities_text,
            "breakfast": "breakfast" in amenities_text,
            "provider": "Direct Partner",
            "property_token": p.get("property_token", ""),
            "url": p.get("link") or f"https://www.booking.com/searchresults.html?ss={city}",
        })

    return jsonify(formatted)


@app.route("/api/hotel-offers")
def hotel_offers():
    prop_token = request.args.get("property_token", "").strip()
    checkin = request.args.get("checkin", "2026-12-20").strip()
    checkout = request.args.get("checkout", "2026-12-23").strip()
    adults = request.args.get("adults", "2").strip()

    if not prop_token:
        return jsonify({"error": "Missing property_token"}), 400

    params = {
        "engine": "google_hotels",
        "property_token": prop_token,
        "check_in_date": checkin,
        "check_out_date": checkout,
        "adults": adults,
        "currency": "USD",
        "hl": "en",
        "api_key": SERPAPI_KEY,
    }

    resp = requests.get("https://serpapi.com/search.json", params=params, timeout=30)
    data = resp.json()

    if "error" in data:
        return jsonify({"error": data["error"]}), 400

    offers = []
    for bucket_key in ("prices", "featured_prices"):
        for item in data.get(bucket_key, []):
            link = item.get("link") or item.get("url")
            rate = item.get("rate_per_night", {}) if isinstance(item.get("rate_per_night"), dict) else {}
            price = item.get("extracted_price") or rate.get("extracted_lowest")
            if link:
                offers.append({
                    "source": item.get("source", "Booking Provider"),
                    "price": price,
                    "url": link,
                })

    return jsonify({
        "offers": offers,
        "property_link": data.get("link", ""),
    })
