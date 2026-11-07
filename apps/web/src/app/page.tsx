
"use client";

import { useState, type FormEvent } from "react";

export default function Home() {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [passengers, setPassengers] = useState("2");
  const [submitted, setSubmitted] = useState(false);

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <main>
      <header className="navbar">
        <a className="brand" href="/">FRANCE<span>TRANSFER</span></a>
        <nav>
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#why-us">Why Us</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="nav-button" href="#booking">Book Your Ride</a>
      </header>

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">PREMIUM PRIVATE TRANSFERS IN FRANCE</p>
          <h1>Experience France<br />in Comfort & Style</h1>
          <p className="hero-subtitle">
            Private airport transfers, professional chauffeurs,
            and unforgettable journeys across France.
          </p>
          <a href="#booking" className="primary-button">
            Book Your Transfer →
          </a>
        </div>
      </section>

      <section className="booking-section" id="booking">
        <div className="booking-card">
          <div className="section-heading">
            <p className="eyebrow">PLAN YOUR JOURNEY</p>
            <h2>Book Your Private Transfer</h2>
            <p>Tell us where you're going. We'll take care of the rest.</p>
          </div>

          <form className="booking-form" onSubmit={handleSearch}>
            <label>
              Pickup Location
              <input
                type="text"
                placeholder="e.g. Paris CDG Airport"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                required
              />
            </label>

            <label>
              Drop-off Location
              <input
                type="text"
                placeholder="e.g. Eiffel Tower, Paris"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                required
              />
            </label>

            <label>
              Travel Date
              <input
                type="date"
                value={date}
                min={new Date().toLocaleDateString("en-CA")}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            <label>
              Passengers
              <select
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>{n} Passenger{n > 1 ? "s" : ""}</option>
                ))}
              </select>
            </label>

            <button className="search-button" type="submit">
              Search Transfer →
            </button>
          </form>

          {submitted && (
            <div className="booking-result" role="status">
              <strong>Your journey details</strong>
              <p>{pickup} → {destination}</p>
              <p>{date} · {passengers} passenger(s)</p>
              <small>
                Frontend preview only. Live prices and booking confirmation
                will be enabled when we connect the backend.
              </small>
              <button onClick={() => setSubmitted(false)}>
                Edit journey
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="services-section" id="services">
        <div className="section-heading">
          <p className="eyebrow">WHAT WE OFFER</p>
          <h2>Our Premium Services</h2>
          <p>Reliable, comfortable and personalised transportation.</p>
        </div>

        <div className="services-grid">
          <article className="service-card">
            <div className="service-icon">✈</div>
            <h3>Airport Transfers</h3>
            <p>
              Convenient private transfers between airports,
              hotels and destinations across France.
            </p>
          </article>

          <article className="service-card">
            <div className="service-icon">🚘</div>
            <h3>Private Chauffeur</h3>
            <p>
              Comfortable, personalised transportation
              for business and leisure travel.
            </p>
          </article>

          <article className="service-card">
            <div className="service-icon">🗼</div>
            <h3>Private Tours</h3>
            <p>
              Discover iconic French destinations through
              private, flexible sightseeing experiences.
            </p>
          </article>
        </div>
      </section>

      <section className="why-section" id="why-us">
        <div className="section-heading">
          <p className="eyebrow">TRAVEL WITH CONFIDENCE</p>
          <h2>Why Choose Us?</h2>
        </div>
        <div className="features-grid">
          <div><h3>Professional Service</h3><p>Travel with confidence and comfort.</p></div>
          <div><h3>Private Transfers</h3><p>Enjoy your journey without shared rides.</p></div>
          <div><h3>Easy Reservations</h3><p>A convenient online booking experience.</p></div>
        </div>
      </section>

      <section className="contact-section" id="contact">
        <h2>Ready to Explore France?</h2>
        <p>Start planning your next private journey.</p>
        <a className="primary-button" href="#booking">Plan Your Journey →</a>
      </section>

      <footer>
        <a className="brand" href="/">FRANCE<span>TRANSFER</span></a>
        <p>Private transfers and travel experiences in France.</p>
        <p>© {new Date().getFullYear()} France Transfer. All rights reserved.</p>
      </footer>
    </main>
  );
}
