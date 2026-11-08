
import BookingForm from "./components/BookingForm";

export default function Home() {
  return (
    <main>
      {/* NAVIGATION */}
      <header className="navbar">
        <a className="brand" href="/">
          Vs<span>transfer</span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#why-us">Why Us</a>
          <a href="#contact">Contact</a>
        </nav>

        <a className="nav-button" href="#booking">
          Book Your Ride
        </a>
      </header>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="eyebrow">
            PREMIUM PRIVATE TRANSFERS IN FRANCE
          </p>

          <h1>
            Experience France
            <br />
            in Comfort & Style
          </h1>

          <p className="hero-subtitle">
            Private airport transfers, professional chauffeurs,
            and unforgettable journeys across France.
          </p>

          <a href="#booking" className="primary-button">
            Book Your Transfer &rarr;
          </a>
        </div>
      </section>

      {/* NEW BOOKING FORM */}
      <section className="booking-section" id="booking">
        <BookingForm />
      </section>

      <section className="services-section" id="services">
  <div className="section-heading">
    <p className="eyebrow">WHAT WE OFFER</p>
    <h2>Our Premium Services</h2>
    <p>
      Reliable, comfortable and personalised transportation across France.
    </p>
  </div>

  <div className="services-grid">
    <article className="service-card luxury-card">
      <div className="service-card-image service-airport">
        <span className="service-badge">Airport</span>
      </div>
      <div className="service-card-content">
        <h3>Airport Transfers</h3>
        <p>
          Smooth private transfers between airports, hotels and key
          destinations across France with comfort and reliability.
        </p>
        <a href="#booking" className="service-link">
          Book this service →
        </a>
      </div>
    </article>

    <article className="service-card luxury-card">
      <div className="service-card-image service-chauffeur">
        <span className="service-badge">Luxury</span>
      </div>
      <div className="service-card-content">
        <h3>Private Chauffeur</h3>
        <p>
          Premium chauffeur-driven journeys for business meetings,
          city travel and personalised day-to-day transportation.
        </p>
        <a href="#booking" className="service-link">
          Book this service →
        </a>
      </div>
    </article>

    <article className="service-card luxury-card">
      <div className="service-card-image service-tour">
        <span className="service-badge">Explore</span>
      </div>
      <div className="service-card-content">
        <h3>Private Tours</h3>
        <p>
          Discover Paris and iconic French destinations through elegant,
          flexible and fully private sightseeing experiences.
        </p>
        <a href="#booking" className="service-link">
          Book this service →
        </a>
      </div>
    </article>
  </div>
</section>

      
{/* POPULAR TRANSFERS */}
<section className="popular-routes">
  <div className="section-heading">
    <p className="eyebrow">POPULAR JOURNEYS</p>
    <h2>Discover Our Popular Transfers</h2>
    <p>
      Explore popular private transfer routes around Paris.
    </p>
  </div>

  <div className="routes-grid">
    <article className="route-card">
      <div className="route-number">01</div>
      <div className="route-details">
        <span className="route-label">AIRPORT TRANSFER</span>
        <h3>Charles de Gaulle Airport</h3>
        <p>Paris City Centre</p>
        <a href="#booking" className="route-link">
          Plan This Transfer &rarr;
        </a>
      </div>
    </article>

    <article className="route-card">
      <div className="route-number">02</div>
      <div className="route-details">
        <span className="route-label">AIRPORT TRANSFER</span>
        <h3>Orly Airport</h3>
        <p>Paris City Centre</p>
        <a href="#booking" className="route-link">
          Plan This Transfer &rarr;
        </a>
      </div>
    </article>

    <article className="route-card">
      <div className="route-number">03</div>
      <div className="route-details">
        <span className="route-label">PRIVATE TRANSFER</span>
        <h3>Paris City Centre</h3>
        <p>Disneyland Paris</p>
        <a href="#booking" className="route-link">
          Plan This Transfer &rarr;
        </a>
      </div>
    </article>
  </div>
</section>


      {/* WHY CHOOSE US */}
      <section className="why-section" id="why-us">
        <div className="section-heading">
          <p className="eyebrow">TRAVEL WITH CONFIDENCE</p>
          <h2>Why Choose Us?</h2>
        </div>

        <div className="features-grid">
          <div>
            <h3>Professional Service</h3>
            <p>Travel with confidence and comfort.</p>
          </div>

          <div>
            <h3>Private Transfers</h3>
            <p>Enjoy your journey without shared rides.</p>
          </div>

          <div>
            <h3>Easy Reservations</h3>
            <p>A convenient online booking experience.</p>
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="contact-section" id="contact">
        <h2>Ready to Explore France?</h2>
        <p>Start planning your next private journey.</p>

        <a className="primary-button" href="#booking">
          Plan Your Journey &rarr;
        </a>
      </section>

      {/* FOOTER */}
      <footer>
        <a className="brand" href="/">
          FRANCE<span>TRANSFER</span>
        </a>

        <p>
          Private transfers and travel experiences in France.
        </p>

        <p>
          &copy; {new Date().getFullYear()} France Transfer.
          All rights reserved.
        </p>
      </footer>
    </main>
  );
}
