// From pages/events.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Events - EduMaster","footer":"list","validate":false,"banner":true};

export function Events() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Events
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Events
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Upcoming Events
              </span>
              <h2>
                Join Our Community
              </h2>
              <p>
                Workshops, webinars, and networking events to enhance your learning.
              </p>
            </R>
            <div className="events-grid">
              <R as="div" className="card event-card reveal reveal-delay-1">
                <div className="event-date">
                  <span className="event-date__day">
                    15
                  </span>
                  <div>
                    <span className="event-date__month">
                      January 2026
                    </span>
                    <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
                      10:00 AM - 2:00 PM
                    </p>
                  </div>
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Workshop
                  </span>
                  <h3 className="card__title">
                    AI & Machine Learning Bootcamp
                  </h3>
                  <p className="card__text">
                    Hands-on workshop exploring the latest in artificial intelligence and ML applications.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="map-pin" className="icon-inline" />
                    {" Main Campus, Hall A"}
                  </span>
                  <Link to="/pages/event-details.html" className="btn btn-outline btn-sm">
                    Register
                  </Link>
                </div>
              </R>
              <R as="div" className="card event-card reveal reveal-delay-2">
                <div className="event-date">
                  <span className="event-date__day">
                    22
                  </span>
                  <div>
                    <span className="event-date__month">
                      January 2026
                    </span>
                    <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
                      2:00 PM - 5:00 PM
                    </p>
                  </div>
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Webinar
                  </span>
                  <h3 className="card__title">
                    Career Pathways in Tech
                  </h3>
                  <p className="card__text">
                    Industry leaders share insights on building a successful technology career.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="laptop" className="icon-inline" />
                    {" Online (Zoom)"}
                  </span>
                  <Link to="/pages/event-details.html" className="btn btn-outline btn-sm">
                    Register
                  </Link>
                </div>
              </R>
              <R as="div" className="card event-card reveal reveal-delay-3">
                <div className="event-date">
                  <span className="event-date__day">
                    05
                  </span>
                  <div>
                    <span className="event-date__month">
                      February 2026
                    </span>
                    <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
                      9:00 AM - 4:00 PM
                    </p>
                  </div>
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Conference
                  </span>
                  <h3 className="card__title">
                    Annual Education Summit 2026
                  </h3>
                  <p className="card__text">
                    A full-day conference featuring keynote speakers, panels, and networking sessions.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="map-pin" className="icon-inline" />
                    {" Convention Center"}
                  </span>
                  <Link to="/pages/event-details.html" className="btn btn-outline btn-sm">
                    Register
                  </Link>
                </div>
              </R>
              <R as="div" className="card event-card reveal reveal-delay-4">
                <div className="event-date">
                  <span className="event-date__day">
                    18
                  </span>
                  <div>
                    <span className="event-date__month">
                      February 2026
                    </span>
                    <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
                      6:00 PM - 8:00 PM
                    </p>
                  </div>
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Networking
                  </span>
                  <h3 className="card__title">
                    Alumni Networking Night
                  </h3>
                  <p className="card__text">
                    Connect with successful alumni, build relationships, and explore career opportunities.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="map-pin" className="icon-inline" />
                    {" Campus Lounge"}
                  </span>
                  <Link to="/pages/event-details.html" className="btn btn-outline btn-sm">
                    Register
                  </Link>
                </div>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
