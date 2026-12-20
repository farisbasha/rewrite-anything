// From pages/event-details.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { VError, VForm, VGroup, VInput, VSuccess } from '../site/forms';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"AI & ML Bootcamp - EduMaster","footer":"detail","validate":true,"banner":true};

export function EventDetails() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              AI & Machine Learning Bootcamp
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <Link to="/pages/events.html">
                Events
              </Link>
              <span>
                /
              </span>
              <span>
                AI & ML Bootcamp
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "48px" }}>
              <R as="div" className="reveal-left">
                <div style={{ background: "var(--color-primary-lighter)", padding: "32px", borderRadius: "16px", marginBottom: "24px" }}>
                  <h1 style={{ fontSize: "3rem", fontWeight: "800", color: "var(--color-primary)", lineHeight: "1" }}>
                    15
                  </h1>
                  <p style={{ fontWeight: "600", color: "var(--color-primary-dark)" }}>
                    January 2026
                  </p>
                  <p style={{ color: "var(--color-text-muted)" }}>
                    10:00 AM - 2:00 PM
                  </p>
                  <p style={{ color: "var(--color-text-muted)" }}>
                    <Icon name="map-pin" className="icon-inline" />
                    {" Main Campus, Hall A"}
                  </p>
                </div>
                <span className="card__category">
                  Workshop
                </span>
                <h2 style={{ margin: "8px 0 16px" }}>
                  About This Event
                </h2>
                <p style={{ color: "var(--color-text-muted)", lineHeight: "1.8", marginBottom: "16px" }}>
                  Join us for an intensive 4-hour bootcamp exploring the latest developments in artificial intelligence and machine learning. This hands-on workshop is designed for both beginners and intermediate learners who want to understand how AI is shaping the future.
                </p>
                <h3 style={{ marginBottom: "12px" }}>
                  What You'll Experience
                </h3>
                <ul style={{ listStyle: "disc", paddingLeft: "20px", color: "var(--color-text-muted)", lineHeight: "2" }}>
                  <li>
                    Live coding sessions with TensorFlow and PyTorch
                  </li>
                  <li>
                    Build and train your first neural network
                  </li>
                  <li>
                    Understand large language models (LLMs)
                  </li>
                  <li>
                    Network with industry professionals
                  </li>
                  <li>
                    Hands-on exercises with real datasets
                  </li>
                </ul>
              </R>
              <R as="div" className="reveal-right">
                <div className="card" style={{ padding: "32px", position: "sticky", top: "88px" }}>
                  <h3 style={{ marginBottom: "16px" }}>
                    Register Now
                  </h3>
                  <div style={{ display: "flex", gap: "16px", marginBottom: "16px", fontSize: "0.9rem" }}>
                    <div>
                      <strong>
                        <Icon name="calendar" className="icon-inline" />
                        {" Date:"}
                      </strong>
                      <br />
                      Jan 15, 2026
                    </div>
                    <div>
                      <strong>
                        <Icon name="clock" className="icon-inline" />
                        {" Time:"}
                      </strong>
                      <br />
                      10:00 AM - 2:00 PM
                    </div>
                  </div>
                  <div style={{ marginBottom: "16px", fontSize: "0.9rem" }}>
                    <strong>
                      <Icon name="map-pin" className="icon-inline" />
                      {" Location:"}
                    </strong>
                    <br />
                    Main Campus, Hall A
                    <br />
                    123 Education Avenue
                  </div>
                  <div style={{ marginBottom: "24px", fontSize: "0.9rem" }}>
                    <strong>
                      <Icon name="dollar-sign" className="icon-inline" />
                      {" Price:"}
                    </strong>
                    <br />
                    <span style={{ fontSize: "1.5rem", fontWeight: "700", color: "var(--color-primary)" }}>
                      Free
                    </span>
                  </div>
                  <VForm>
                    <VGroup className="form-group">
                      <label htmlFor="evname">
                        Full Name
                      </label>
                      <VInput type="text" id="evname" className="form-control" rules="required" placeholder="Your name" />
                      <VError />
                    </VGroup>
                    <VGroup className="form-group">
                      <label htmlFor="evemail">
                        Email
                      </label>
                      <VInput type="email" id="evemail" className="form-control" rules="required|email" placeholder="your@email.com" />
                      <VError />
                    </VGroup>
                    <button type="submit" className="btn btn-accent btn-lg" style={{ width: "100%" }}>
                      Register for Event →
                    </button>
                    <VSuccess style={{ marginTop: "16px" }}>
                      <Icon name="check-circle" className="icon-inline" />
                      {" Successfully registered! See you there."}
                    </VSuccess>
                  </VForm>
                </div>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
