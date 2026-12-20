// From pages/pricing.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Pricing - EduMaster","footer":"list","validate":false,"banner":true};

export function Pricing() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Pricing Plans
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Pricing
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Choose Your Plan
              </span>
              <h2>
                Flexible Pricing for Every Learner
              </h2>
              <p>
                Select the plan that fits your goals and budget. No hidden fees, cancel anytime.
              </p>
            </R>
            <div className="pricing-grid">
              <R as="div" className="pricing-card reveal reveal-delay-1">
                <h3>
                  Basic
                </h3>
                <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                  For casual learners
                </p>
                <div className="pricing-card__price">
                  $49
                  <span>
                    /month
                  </span>
                </div>
                <ul className="pricing-card__features">
                  <li>
                    Access to 50+ courses
                  </li>
                  <li>
                    Community forum access
                  </li>
                  <li>
                    Monthly Q&A sessions
                  </li>
                  <li>
                    Course completion certificates
                  </li>
                  <li>
                    Email support
                  </li>
                </ul>
                <Link to="/pages/admissions.html" className="btn btn-outline btn-lg" style={{ width: "100%" }}>
                  Get Started
                </Link>
              </R>
              <R as="div" className="pricing-card pricing-card--featured reveal reveal-delay-2">
                <div className="pricing-card__badge">
                  Most Popular
                </div>
                <h3>
                  Professional
                </h3>
                <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                  For dedicated learners
                </p>
                <div className="pricing-card__price">
                  $99
                  <span>
                    /month
                  </span>
                </div>
                <ul className="pricing-card__features">
                  <li>
                    All 500+ courses included
                  </li>
                  <li>
                    Priority community access
                  </li>
                  <li>
                    Weekly live workshops
                  </li>
                  <li>
                    Industry-recognized certificates
                  </li>
                  <li>
                    Priority email & chat support
                  </li>
                  <li>
                    1-on-1 mentoring (monthly)
                  </li>
                </ul>
                <Link to="/pages/admissions.html" className="btn btn-accent btn-lg" style={{ width: "100%" }}>
                  Get Started
                </Link>
              </R>
              <R as="div" className="pricing-card reveal reveal-delay-3">
                <h3>
                  Enterprise
                </h3>
                <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                  For teams & organizations
                </p>
                <div className="pricing-card__price">
                  $249
                  <span>
                    /month
                  </span>
                </div>
                <ul className="pricing-card__features">
                  <li>
                    Everything in Professional
                  </li>
                  <li>
                    Up to 20 team members
                  </li>
                  <li>
                    Custom learning paths
                  </li>
                  <li>
                    Dedicated account manager
                  </li>
                  <li>
                    Advanced analytics dashboard
                  </li>
                  <li>
                    24/7 priority support
                  </li>
                  <li>
                    On-site workshops available
                  </li>
                </ul>
                <Link to="/pages/admissions.html" className="btn btn-outline btn-lg" style={{ width: "100%" }}>
                  Get Started
                </Link>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
