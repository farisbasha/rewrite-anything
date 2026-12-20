// From pages/contact.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { VError, VForm, VGroup, VInput, VSuccess, VTextarea } from '../site/forms';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Contact Us - EduMaster","footer":"list","validate":true,"banner":true};

export function Contact() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Contact Us
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Contact
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Get In Touch
              </span>
              <h2>
                We'd Love to Hear From You
              </h2>
              <p>
                Have questions? Our team is here to help and will respond within 24 hours.
              </p>
            </R>
            <div className="contact__grid">
              <R as="div" className="contact__info reveal-left">
                <div className="card contact-info-card">
                  <div className="contact__info-icon" style={{ background: "var(--color-primary-lighter)", color: "var(--color-primary)" }}>
                    <Icon name="map-pin" />
                  </div>
                  <div className="contact__info-text">
                    <h4>
                      Visit Us
                    </h4>
                    <p>
                      Education Avenue, Knowledge City, xyz
                    </p>
                  </div>
                </div>
                <div className="card contact-info-card">
                  <div className="contact__info-icon" style={{ background: "var(--color-success-light)", color: "var(--color-success)" }}>
                    <Icon name="mail" />
                  </div>
                  <div className="contact__info-text">
                    <h4>
                      Email Us
                    </h4>
                    <p>
                      info@edumaster.edu
                    </p>
                  </div>
                </div>
                <div className="card contact-info-card">
                  <div className="contact__info-icon" style={{ background: "var(--color-accent-light)", color: "var(--color-accent)" }}>
                    <Icon name="phone" />
                  </div>
                  <div className="contact__info-text">
                    <h4>
                      Call Us
                    </h4>
                    <p>
                      +923144444010
                    </p>
                  </div>
                </div>
                <div className="card contact-info-card">
                  <div className="contact__info-icon" style={{ background: "var(--color-primary-lighter)", color: "var(--color-primary-light)" }}>
                    <Icon name="clock" />
                  </div>
                  <div className="contact__info-text">
                    <h4>
                      Office Hours
                    </h4>
                    <p>
                      Mon-Fri: 8:00 AM - 6:00 PM
                      <br />
                      Sat: 9:00 AM - 1:00 PM
                    </p>
                  </div>
                </div>
              </R>
              <R as="div" className="card contact-form-card reveal-right">
                <VForm style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
                  <VSuccess>
                    <Icon name="check-circle" className="icon-inline" />
                    {" Thank you! Your message has been sent successfully."}
                  </VSuccess>
                  <div className="contact-form-grid-2col">
                    <VGroup className="form-group" style={{ margin: "0" }}>
                      <label htmlFor="name">
                        Full Name
                      </label>
                      {' '}
                      <VInput type="text" id="name" className="form-control" rules="required" placeholder="Your full name" />
                      {' '}
                      <VError />
                    </VGroup>
                    <VGroup className="form-group" style={{ margin: "0" }}>
                      <label htmlFor="email">
                        Email Address
                      </label>
                      {' '}
                      <VInput type="email" id="email" className="form-control" rules="required|email" placeholder="your@email.com" />
                      {' '}
                      <VError />
                    </VGroup>
                  </div>
                  <div className="contact-form-grid-2col">
                    <VGroup className="form-group" style={{ margin: "0" }}>
                      <label htmlFor="phone">
                        Phone Number
                      </label>
                      {' '}
                      <VInput type="tel" id="phone" className="form-control" rules="phone" placeholder="+1 (555) 000-0000" />
                      {' '}
                      <VError />
                    </VGroup>
                    <VGroup className="form-group" style={{ margin: "0" }}>
                      <label htmlFor="subject">
                        Subject
                      </label>
                      {' '}
                      <VInput type="text" id="subject" className="form-control" rules="required" placeholder="How can we help?" />
                      {' '}
                      <VError />
                    </VGroup>
                  </div>
                  <VGroup className="form-group" style={{ margin: "0" }}>
                    <label htmlFor="msg">
                      Message
                    </label>
                    {' '}
                    <VTextarea id="msg" className="form-control" rules="required|minLength:10" placeholder="Tell us more..." />
                    {' '}
                    <VError />
                  </VGroup>
                  <button type="submit" className="btn btn-primary btn-lg" style={{ alignSelf: "flex-start" }}>
                    Send Message →
                  </button>
                </VForm>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
