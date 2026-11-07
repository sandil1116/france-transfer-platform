
"use client";

import { useState, type FormEvent } from "react";

type TripType = "one-way" | "return";

export default function BookingForm() {
  const [tripType, setTripType] = useState<TripType>("one-way");
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [passengers, setPassengers] = useState("2");
  const [luggage, setLuggage] = useState("2");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="booking-card">
      <div className="section-heading">
        <p className="eyebrow">PLAN YOUR JOURNEY</p>
        <h2>Book Your Private Transfer</h2>
        <p>Comfortable journeys throughout France.</p>
      </div>

      <div className="trip-tabs">
        <button type="button"
          className={tripType === "one-way" ? "active" : ""}
          onClick={() => {
            setTripType("one-way");
            setSubmitted(false);
          }}>
          One Way
        </button>
        <button type="button"
          className={tripType === "return" ? "active" : ""}
          onClick={() => {
            setTripType("return");
            setSubmitted(false);
          }}>
          Return Trip
        </button>
      </div>

      <form className="booking-form" onSubmit={handleSubmit}>
        <label>
          Pickup Location
          <input required value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            placeholder="Paris CDG Airport" />
        </label>

        <label>
          Drop-off Location
          <input required value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Paris City Centre" />
        </label>

        <label>
          Pickup Date
          <input type="date" required value={date}
            onChange={(e) => setDate(e.target.value)} />
        </label>

        <label>
          Pickup Time
          <input type="time" required value={time}
            onChange={(e) => setTime(e.target.value)} />
        </label>

        {tripType === "return" && (
          <label>
            Return Date
            <input type="date" required min={date || undefined}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)} />
          </label>
        )}

        <label>
          Passengers
          <select value={passengers}
            onChange={(e) => setPassengers(e.target.value)}>
            {Array.from({ length: 8 }, (_, i) => i + 1)
              .map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>

        <label>
          Luggage Pieces
          <select value={luggage}
            onChange={(e) => setLuggage(e.target.value)}>
            {Array.from({ length: 9 }, (_, i) => i)
              .map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>

        <button className="search-button" type="submit">
          Review Journey →
        </button>
      </form>

      {submitted && (
        <div className="booking-result" role="status">
          <strong>Journey Summary</strong>
          <p>{pickup} → {destination}</p>
          <p>Departure: {date} at {time}</p>
          <p>Trip: {tripType === "return" ? "Return" : "One Way"}</p>
          {tripType === "return" && <p>Return: {returnDate}</p>}
          <p>Passengers: {passengers} · Luggage: {luggage}</p>
          <small>
            Your journey details are ready. Live fare calculation and
            booking will be enabled after backend integration.
          </small>
        </div>
      )}
    </div>
  );
}
