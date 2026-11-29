import os
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Allows your GitHub Pages site to talk to localhost:5000

SERPAPI_KEY = os.environ.get("SERPAPI_KEY", "18c9397e2101aa367aaad777637482d40ae41bad4d5b6c581aafd49e825016d0")

@app.route("/api/flights")
def live_flights():
    origin = request.args.get("from", "TLV")
    dest = request.args.get("to", "TYO")
    date = request.args.get("date")

    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": dest,
        "outbound_date": date,
        "type": "2",  # One-way
        "currency": "USD",
        "api_key": SERPAPI_KEY
    }
    data = requests.get("https://serpapi.com/search.json", params=params).json()
    raw_options = data.get("best_flights", []) + data.get("other_flights", [])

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
                "from": leg["departure_airport"]["id"],
                "to": leg["arrival_airport"]["id"],
                "flightNo": leg.get("flight_number", ""),
                "layover": layover_text
            })

        # Direct booking link via Google Flights booking token or airline site
        token = opt.get("booking_token", "")
        direct_url = f"https://www.google.com/travel/flights/booking?token={token}" if token else data.get("search_metadata", {}).get("google_flights_url", "")

        main_airline = flights_list[0].get("airline", "Airline") if flights_list else "Airline"
        formatted.append({
            "id": idx + 1,
            "airline": main_airline,
            "carrierGroup": main_airline,
            "provider": main_airline,
            "departTime": flights_list[0]["departure_airport"]["time"].split(" ")[-1],
            "arriveTime": flights_list[-1]["arrival_airport"]["time"].split(" ")[-1],
            "durationMins": opt.get("total_duration", 0),
            "basePrice": opt.get("price", 0),
            "baggageFee": 65,  # Can be refined per carrier fare rules
            "cabinBag": "backpack" if "Wizz" in main_airline or "Ryanair" in main_airline else "trolley",
            "cabinNote": "Verify exact fare tier on airline checkout",
            "legs": legs,
            "booking_token": opt.get("booking_token", ""),
            "bookingUrl": direct_url
        })

    return jsonify(formatted)

@app.route("/api/hotels")
def live_hotels():
    city = request.args.get("city", "Tokyo")
    checkin = request.args.get("checkin")
    checkout = request.args.get("checkout")
    adults = request.args.get("adults", "2")

    params = {
        "engine": "google_hotels",
        "q": f"Hotels in {city}",
        "check_in_date": checkin,
        "check_out_date": checkout,
        "adults": adults,
        "currency": "USD",
        "api_key": SERPAPI_KEY
    }
    data = requests.get("https://serpapi.com/search.json", params=params).json()
    properties = data.get("properties", [])

    formatted = []
    for p in properties[:15]:
        rate_info = p.get("rate_per_night", {})
        price_val = rate_info.get("extracted_lowest", 0)
        if not price_val:
            continue
        rating_val = round(float(p.get("overall_rating", 4.2)) * 2, 1)
        formatted.append({
            "name": p.get("name"),
            "neighborhood": p.get("description", city),
            "rating": rating_val,
            "ratingText": f"{rating_val} Guest Score",
            "pricePerNight": price_val,
            "freeCancel": "Free cancellation" in str(p.get("amenities", [])),
            "breakfast": "Free breakfast" in str(p.get("amenities", [])),
            "provider": "Direct Partner",
            "url": p.get("link", f"https://www.booking.com/searchresults.html?ss={city}")
        })

    return jsonify(formatted)

if __name__ == "__main__":
    app.run(port=5000, debug=True)


@app.route("/api/flight-booking")
def flight_booking():
    origin = request.args.get("from", "TLV")
    dest = request.args.get("to", "TYO")
    date = request.args.get("date")
    token = request.args.get("booking_token", "")

    if not token:
        return jsonify({"error": "Missing booking_token"}), 400

    params = {
        "engine": "google_flights",
        "departure_id": origin,
        "arrival_id": dest,
        "outbound_date": date,
        "type": "2",
        "currency": "USD",
        "booking_token": token,
        "api_key": SERPAPI_KEY
    }
    data = requests.get("https://serpapi.com/search.json", params=params).json()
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
                "url": url
            })

    return jsonify({
        "options": parsed_options,
        "fallback_url": data.get("search_metadata", {}).get("google_flights_url", "")
    })


if __name__ == "__main__":
    app.run(port=5000, debug=True)
