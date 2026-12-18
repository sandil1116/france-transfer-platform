
import Image from "next/image";
import BookingForm from "./components/BookingForm";
import Navbar from "./components/Navbar";

// ============================================
// VSTRANSFER - POPULAR DESTINATIONS
// ============================================

const popularDestinations = [
  {
    number: "01",
    category: "AIRPORT TRANSFERS",
    name: "Charles de Gaulle Airport",
    description:
      "Enjoy convenient private transfers to and from Paris Charles de Gaulle Airport.",
    image: "/destinations/cdg.jpg",
  },
  {
    number: "02",
    category: "AIRPORT TRANSFERS",
    name: "Orly Airport",
    description:
      "Travel comfortably between Paris Orly Airport and your chosen destination.",
    image: "/destinations/orly.jpg",
  },
  {
    number: "03",
    category: "AIRPORT TRANSFERS",
    name: "Beauvais Airport",
    description:
      "Discover comfortable private transportation between Beauvais Airport and Paris.",
    image: "/destinations/beauvais.jpg",
  },
  {
    number: "04",
    category: "DISNEYLAND TRANSFERS",
    name: "Disneyland Paris",
    description:
      "Enjoy a comfortable private journey to the magical world of Disneyland Paris.",
    image: "/destinations/disneyland-v2.jpg",
  },
  {
    number: "05",
    category: "CITY TRANSFERS",
    name: "Paris City",
    description:
      "Explore convenient transfers serving Paris hotels, railway stations and the city.",
    image: "/destinations/paris-v2.jpg",
  },
  {
    number: "06",
    category: "BUSINESS DISTRICT",
    name: "La Défense",
    description:
      "Travel comfortably to La Défense, the modern business district of Paris.",
    image: "/destinations/la-defense.jpg",
  },
];

// ============================================
// WHY CHOOSE US
// ============================================

type FeatureIconType =
  | "shield"
  | "car"
  | "price"
  | "baby";

const whyFeatures: {
  number: string;
  icon: FeatureIconType;
  title: string;
  description: string;
}[] = [
  {
    number: "01",
    icon: "shield",
    title: "Professional Service",
    description:
      "Enjoy a comfortable journey with professional drivers and a service focused on your travel needs.",
  },
  {
    number: "02",
    icon: "car",
    title: "Comfortable Private Transfers",
    description:
      "Travel privately with your family, friends or group, without sharing your journey with other passengers.",
  },
  {
    number: "03",
    icon: "price",
    title: "Clear Transfer Fares",
    description:
      "Check the fare for your selected route, passenger count and journey type before making an enquiry.",
  },
  {
    number: "04",
    icon: "baby",
    title: "Free Baby & Booster Seats",
    description:
      "Travelling with little ones? Baby and booster seats are provided free of charge for your journey.",
  },
];

function FeatureIcon({
  type,
}: {
  type: FeatureIconType;
}) {
  const iconProps = {
    width: 30,
    height: 30,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (type === "shield") {
    return (
      <svg {...iconProps}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }

  if (type === "car") {
    return (
      <svg {...iconProps}>
        <path d="M5 17h14l1-6-2-5H6l-2 5 1 6z" />
        <path d="M5 11h14" />
        <circle cx="7.5" cy="14" r="1" />
        <circle cx="16.5" cy="14" r="1" />
        <path d="M5 17v2M19 17v2" />
      </svg>
    );
  }

  if (type === "price") {
    return (
      <svg {...iconProps}>
        <path d="M20 12V5a2 2 0 0 0-2-2h-7L3 11l9 9 8-8z" />
        <circle cx="16" cy="8" r="1" />
        <path d="M8 13h5" />
      </svg>
    );
  }

  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 10h.01M15 10h.01" />
      <path d="M8.5 14a4 4 0 0 0 7 0" />
      <path d="M12 3c-1 2-2 2-2 4" />
    </svg>
  );
}

// ============================================
// COMPANY DETAILS
// ============================================

const companyEmail = "vstransferparis@gmail.com";

const companyAddress =
  "01 allée Charles IX, 94150 Rungis, France";

// ============================================
// HOMEPAGE
// ============================================

export default function Home() {
  return (
    <main>
      {/* NAVIGATION */}
      <Navbar />

      {/* =====================================
          HERO WITH BOOKING FORM
      ===================================== */}

      <section
        className="hero hero-with-booking"
        id="home"
      >
        {/* LEFT SIDE */}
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
            Private airport transfers, professional
            chauffeurs and comfortable journeys
            across Paris and France.
          </p>

          <div
            className="hero-highlights"
            aria-label="Our transfer services"
          >
            <span>Paris Airports</span>
            <span>Disneyland Paris</span>
            <span>Private Transfers</span>
          </div>

          <a
            className="hero-mobile-cta"
            href="#booking"
          >
            Check Transfer Prices &darr;
          </a>
        </div>

        {/* RIGHT SIDE - PRICE CHECKER */}
        <div
          className="hero-booking"
          id="booking"
        >
          <BookingForm />
        </div>
      </section>

      {/* =====================================
          PREMIUM SERVICES
      ===================================== */}

      <section
        className="services-section"
        id="services"
      >
        <div className="section-heading">
          <p className="eyebrow">
            WHAT WE OFFER
          </p>

          <h2>Our Premium Services</h2>

          <p>
            Reliable, comfortable and personalised
            transportation across France.
          </p>
        </div>

        <div className="services-grid">
          {/* AIRPORT TRANSFERS */}
          <article className="service-card luxury-card">
            <div className="service-card-image service-airport">
              <span className="service-badge">
                Airport
              </span>
            </div>

            <div className="service-card-content">
              <h3>Airport Transfers</h3>

              <p>
                Smooth private transfers between airports,
                hotels and key destinations across France
                with comfort and reliability.
              </p>

              <a
                href="#booking"
                className="service-link"
              >
                Check Transfer Prices &rarr;
              </a>
            </div>
          </article>

          {/* PRIVATE CHAUFFEUR */}
          <article className="service-card luxury-card">
            <div className="service-card-image service-chauffeur">
              <span className="service-badge">
                Luxury
              </span>
            </div>

            <div className="service-card-content">
              <h3>Private Chauffeur</h3>

              <p>
                Premium chauffeur-driven journeys for
                business meetings, city travel and
                personalised transportation.
              </p>

              <a
                href="#contact"
                className="service-link"
              >
                Enquire About This Service &rarr;
              </a>
            </div>
          </article>

          {/* PRIVATE TOURS */}
          <article className="service-card luxury-card">
            <div className="service-card-image service-tour">
              <span className="service-badge">
                Explore
              </span>
            </div>

            <div className="service-card-content">
              <h3>Private Tours</h3>

              <p>
                Discover Paris and iconic French
                destinations through elegant, flexible
                and fully private sightseeing experiences.
              </p>

              <a
                href="#contact"
                className="service-link"
              >
                Enquire About This Service &rarr;
              </a>
            </div>
          </article>
        </div>
      </section>

      {/* =====================================
          SIX POPULAR DESTINATIONS
      ===================================== */}

      <section
        className="popular-routes"
        id="destinations"
      >
        <div className="section-heading">
          <p className="eyebrow">
            EXPLORE FRANCE WITH US
          </p>

          <h2>
            Discover Our Popular Destinations
          </h2>

          <p>
            Explore private transfers to Paris airports,
            Disneyland Paris and popular destinations
            around the city.
          </p>
        </div>

        <div className="routes-grid">
          {popularDestinations.map((destination) => (
            <article
              className="route-card destination-photo-card"
              key={destination.number}
            >
              <div className="destination-photo">
                <Image
                  src={destination.image}
                  alt={`View of ${destination.name}`}
                  fill
                  sizes="(max-width: 650px) 100vw, (max-width: 1050px) 50vw, 33vw"
                  className="destination-image"
                />

                <span className="destination-photo-number">
                  {destination.number}
                </span>
              </div>

              <div className="route-details">
                <span className="route-label">
                  {destination.category}
                </span>

                <h3>
                  {destination.name}
                </h3>

                <p>
                  {destination.description}
                </p>

                <a
                  href="#booking"
                  className="route-link"
                >
                  Check Transfer Price &rarr;
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =====================================
          WHY CHOOSE US
      ===================================== */}

      <section
        className="why-section"
        id="why-us"
      >
        <div className="why-container">
          <div className="section-heading why-heading">
            <p className="eyebrow">
              TRAVEL WITH CONFIDENCE
            </p>

            <h2>
              Why Choose VsTransfer?
            </h2>

            <p>
              Your journey deserves more than just
              transportation. Discover a comfortable
              and convenient way to travel around
              Paris and its surrounding destinations.
            </p>

            <div className="why-heading-line" />
          </div>

          <div className="features-grid">
            {whyFeatures.map((feature) => (
              <article
                className="why-feature-card"
                key={feature.number}
              >
                <div className="why-card-top">
                  <div className="why-icon-box">
                    <FeatureIcon
                      type={feature.icon}
                    />
                  </div>

                  <span className="why-card-number">
                    {feature.number}
                  </span>
                </div>

                <h3>
                  {feature.title}
                </h3>

                <p>
                  {feature.description}
                </p>

                <div className="why-card-decoration" />
              </article>
            ))}
          </div>

          <div className="why-bottom">
            <p>
              Discover your next private transfer
              with VsTransfer.
            </p>

            <a
              href="#booking"
              className="why-book-button"
            >
              Explore Transfer Prices
              <span aria-hidden="true">
                &rarr;
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* =====================================
          CONTACT US
      ===================================== */}

      <section
        className="contact-section vs-contact-section"
        id="contact"
      >
        <div className="vs-contact-inner">
          <div className="vs-contact-intro">
            <p className="eyebrow">
              WE WOULD LOVE TO HEAR FROM YOU
            </p>

            <h2>
              Get in Touch With VsTransfer
            </h2>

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
            <h3>
              Contact Information
            </h3>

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

              <address>
                {companyAddress}
              </address>
            </div>

            <div className="vs-contact-item">
              <span className="vs-contact-item-label">
                Travel Enquiries
              </span>

              <p>
                Tell us your pickup location,
                destination, travel date and
                passenger requirements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================
          PROFESSIONAL FOOTER
      ===================================== */}

      <footer className="vs-footer">
        <div className="vs-footer-inner">
          {/* COMPANY */}
          <div className="vs-footer-column vs-footer-brand">
            <a className="brand" href="#home">
              Vs<span>transfer</span>
            </a>

            <p>
              Private airport transfers and
              comfortable journeys around Paris
              and selected destinations in France.
            </p>

            <a
              className="vs-footer-book"
              href="#booking"
            >
              Plan Your Transfer &rarr;
            </a>
          </div>

          {/* QUICK LINKS */}
          <nav
            className="vs-footer-column"
            aria-label="Footer quick links"
          >
            <h3>Quick Links</h3>

            <a href="#home">Home</a>

            <a href="#booking">
              Check Transfer Prices
            </a>

            <a href="#services">
              Our Services
            </a>

            <a href="#destinations">
              Popular Destinations
            </a>

            <a href="#why-us">
              Why Choose Us
            </a>

            <a href="#contact">
              Contact Us
            </a>
          </nav>

          {/* DESTINATIONS */}
          <nav
            className="vs-footer-column"
            aria-label="Footer destinations"
          >
            <h3>Our Destinations</h3>

            {popularDestinations.map((destination) => (
              <a
                href="#destinations"
                key={destination.number}
              >
                {destination.name}
              </a>
            ))}
          </nav>

          {/* CONTACT */}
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

            <a
              href="#contact"
              className="vs-footer-contact-link"
            >
              Contact Information &rarr;
            </a>
          </div>
        </div>

        {/* COPYRIGHT */}
        <div className="vs-footer-bottom">
          <p>
            &copy; {new Date().getFullYear()} VsTransfer.
            All rights reserved.
          </p>

          <p>
            Private Transfers in France
          </p>

          <a href="#home">
            Back to Top &uarr;
          </a>
        </div>
      </footer>
    </main>
  );
}
