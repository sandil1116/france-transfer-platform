
import BookingForm from "./components/BookingForm";

const popularDestinations = [
  {
    number: "01",
    category: "AIRPORT TRANSFERS",
    name: "Charles de Gaulle Airport",
    description:
      "Private transfers to and from Paris CDG Airport.",
  },
  {
    number: "02",
    category: "AIRPORT TRANSFERS",
    name: "Orly Airport",
    description:
      "Comfortable transfers connecting Paris Orly Airport.",
  },
  {
    number: "03",
    category: "AIRPORT TRANSFERS",
    name: "Beauvais Airport",
    description:
      "Private transportation between Beauvais and Paris.",
  },
  {
    number: "04",
    category: "DISNEYLAND TRANSFERS",
    name: "Disneyland Paris",
    description:
      "Comfortable private journeys to Disneyland Paris.",
  },
  {
    number: "05",
    category: "CITY TRANSFERS",
    name: "Paris City",
    description:
      "Transfers serving Paris hotels and railway stations.",
  },
  {
    number: "06",
    category: "BUSINESS DISTRICT",
    name: "La Défense",
    description:
      "Private transportation to the La Défense district.",
  },
];

const companyEmail = "vstransferparis@gmail.com";
const companyAddress =
  "01 allée Charles IX, 94150 Rungis, France";

export default function Home() {
  return (
    <main>
      {/* NAVIGATION */}
      <header className="navbar">
        <a className="brand" href="#home">
          Vs<span>transfer</span>
        </a>

        <nav aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#destinations">Destinations</a>
          <a href="#why-us">Why Us</a>
          <a href="#contact">Contact Us</a>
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
            in Comfort &amp; Style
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

      {/* BOOKING FORM */}
      <section className="booking-section" id="booking">
        <BookingForm />
      </section>

      {/* SERVICES */}
      <section className="services-section" id="services">
        <div className="section-heading">
          <p className="eyebrow">WHAT WE OFFER</p>
          <h2>Our Premium Services</h2>
          <p>
            Reliable, comfortable and personalised
            transportation across France.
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
                Smooth private transfers between airports,
                hotels and key destinations across France
                with comfort and reliability.
              </p>
              <a href="#booking" className="service-link">
                Book this service &rarr;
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
                Premium chauffeur-driven journeys for
                business meetings, city travel and
                personalised transportation.
              </p>
              <a href="#booking" className="service-link">
                Book this service &rarr;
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
                Discover Paris and iconic French destinations
                through elegant, flexible and fully private
                sightseeing experiences.
              </p>
              <a href="#booking" className="service-link">
                Book this service &rarr;
              </a>
            </div>
          </article>
        </div>
      </section>

      {/* SIX POPULAR DESTINATIONS */}
      <section className="popular-routes" id="destinations">
        <div className="section-heading">
          <p className="eyebrow">EXPLORE FRANCE WITH US</p>
          <h2>Discover Our Popular Destinations</h2>
          <p>
            Explore Paris airports, Disneyland Paris
            and popular locations across the city.
          </p>
        </div>

        <div className="routes-grid">
          {popularDestinations.map((destination) => (
            <article
              className="route-card"
              key={destination.number}
            >
              <div className="route-number">
                {destination.number}
              </div>

              <div className="route-details">
                <span className="route-label">
                  {destination.category}
                </span>

                <h3>{destination.name}</h3>
                <p>{destination.description}</p>

                <a href="#booking" className="route-link">
                  Plan Your Transfer &rarr;
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="why-section" id="why-us">
        <div className="section-heading">
          <p className="eyebrow">
            TRAVEL WITH CONFIDENCE
          </p>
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
            <h3>Easy Enquiries</h3>
            <p>
              Explore transfer fares and contact us
              with your journey requirements.
            </p>
          </div>
        </div>
      </section>

      {/* CONTACT US */}
      <section
        className="contact-section vs-contact-section"
        id="contact"
      >
        <div className="vs-contact-inner">
          <div className="vs-contact-intro">
            <p className="eyebrow">
              WE WOULD LOVE TO HEAR FROM YOU
            </p>

            <h2>Get in Touch With VsTransfer</h2>

            <p>
              Have a question about airport transfers,
              private journeys or your next trip to Paris?
              Contact our team with your travel requirements.
            </p>

            <a
              className="primary-button"
              href={`mailto:${companyEmail}?subject=VsTransfer%20Enquiry`}
            >
              Send Us an Email &rarr;
            </a>
          </div>

          <div className="vs-contact-card">
            <h3>Contact Information</h3>

            <div className="vs-contact-item">
              <span className="vs-contact-item-label">
                Email Address
              </span>
              <a href={`mailto:${companyEmail}`}>
                {companyEmail}
              </a>
            </div>

            <div className="vs-contact-item">
              <span className="vs-contact-item-label">
                Office Address
              </span>
              <address>{companyAddress}</address>
            </div>

            <div className="vs-contact-item">
              <span className="vs-contact-item-label">
                Travel Enquiries
              </span>
              <p>
                Tell us your pickup location, destination,
                travel date and passenger requirements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL FOOTER */}
      <footer className="vs-footer">
        <div className="vs-footer-inner">
          {/* COLUMN 1: BRAND */}
          <div className="vs-footer-column vs-footer-brand">
            <a className="brand" href="#home">
              Vs<span>transfer</span>
            </a>

            <p>
              Private airport transfers and comfortable
              journeys around Paris and selected
              destinations in France.
            </p>

            <a className="vs-footer-book" href="#booking">
              Plan Your Transfer &rarr;
            </a>
          </div>

          {/* COLUMN 2: QUICK LINKS */}
          <nav
            className="vs-footer-column"
            aria-label="Footer quick links"
          >
            <h3>Quick Links</h3>

            <a href="#home">Home</a>
            <a href="#booking">Check Transfer Prices</a>
            <a href="#services">Our Services</a>
            <a href="#destinations">Popular Destinations</a>
            <a href="#why-us">Why Choose Us</a>
            <a href="#contact">Contact Us</a>
          </nav>

          {/* COLUMN 3: DESTINATIONS */}
          <nav
            className="vs-footer-column"
            aria-label="Footer destinations"
          >
            <h3>Our Destinations</h3>

            <a href="#destinations">
              Charles de Gaulle Airport
            </a>
            <a href="#destinations">
              Orly Airport
            </a>
            <a href="#destinations">
              Beauvais Airport
            </a>
            <a href="#destinations">
              Disneyland Paris
            </a>
            <a href="#destinations">
              Paris City
            </a>
            <a href="#destinations">
              La Défense
            </a>
          </nav>

          {/* COLUMN 4: CONTACT */}
          <div className="vs-footer-column">
            <h3>Contact Us</h3>

            <span className="vs-footer-label">
              Email
            </span>
            <a href={`mailto:${companyEmail}`}>
              {companyEmail}
            </a>

            <span className="vs-footer-label">
              Address
            </span>
            <address>
              01 allée Charles IX
              <br />
              94150 Rungis
              <br />
              France
            </address>

            <a className="vs-footer-contact-link" href="#contact">
              Contact Information &rarr;
            </a>
          </div>
        </div>

        {/* FOOTER BOTTOM */}
        <div className="vs-footer-bottom">
          <p>
            &copy; {new Date().getFullYear()} VsTransfer.
            All rights reserved.
          </p>

          <p>
            Private Transfers in France
          </p>

          <a href="#home">
            Back to Top 
          </a>
        </div>
      </footer>
    </main>
  );
}
