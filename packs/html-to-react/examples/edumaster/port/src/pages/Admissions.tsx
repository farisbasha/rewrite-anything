// From pages/admissions.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { VError, VForm, VGroup, VInput, VSelect, VSuccess, VTextarea } from '../site/forms';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Admissions - EduMaster","footer":"list","validate":true,"banner":true};

export function Admissions() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Admissions
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Admissions
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <div className="admission__grid">
              <R as="div" className="card admission__steps reveal-left" style={{ background: "var(--color-surface)", padding: "32px", borderRadius: "16px", border: "1px solid var(--color-border)" }}>
                <span className="subtitle">
                  How to Apply
                </span>
                <h2>
                  4 Simple Steps to Enroll
                </h2>
                <p style={{ color: "var(--color-text-muted)", marginBottom: "24px" }}>
                  Our streamlined admission process makes it easy to begin your educational journey.
                </p>
                <div className="admission-step">
                  <div className="admission-step__number">
                    1
                  </div>
                  <div className="admission-step__content">
                    <h4>
                      Choose Your Program
                    </h4>
                    <p>
                      Browse 500+ courses and select the program that aligns with your career goals.
                    </p>
                  </div>
                </div>
                <div className="admission-step">
                  <div className="admission-step__number">
                    2
                  </div>
                  <div className="admission-step__content">
                    <h4>
                      Submit Application
                    </h4>
                    <p>
                      Complete the online form with your academic background and personal statement.
                    </p>
                  </div>
                </div>
                <div className="admission-step">
                  <div className="admission-step__number">
                    3
                  </div>
                  <div className="admission-step__content">
                    <h4>
                      Interview & Assessment
                    </h4>
                    <p>
                      Meet with our admissions team to discuss your pathway to success.
                    </p>
                  </div>
                </div>
                <div className="admission-step">
                  <div className="admission-step__number">
                    4
                  </div>
                  <div className="admission-step__content">
                    <h4>
                      Enroll & Begin
                    </h4>
                    <p>
                      Complete enrollment and start your learning journey with full support.
                    </p>
                  </div>
                </div>
              </R>
              <VForm className="reveal-right" style={{ background: "var(--color-surface)", padding: "32px", borderRadius: "16px", border: "1px solid var(--color-border)" }}>
                <h3 style={{ marginBottom: "24px" }}>
                  Start Your Application
                </h3>
                <VSuccess>
                  <Icon name="check-circle" className="icon-inline" />
                  {" Application submitted! We'll contact you within 48 hours."}
                </VSuccess>
                <VGroup className="form-group">
                  <label htmlFor="fullname">
                    Full Name
                  </label>
                  <VInput type="text" id="fullname" className="form-control" rules="required" placeholder="Your full name" />
                  <VError />
                </VGroup>
                <VGroup className="form-group">
                  <label htmlFor="appemail">
                    Email
                  </label>
                  <VInput type="email" id="appemail" className="form-control" rules="required|email" placeholder="your@email.com" />
                  <VError />
                </VGroup>
                <VGroup className="form-group">
                  <label htmlFor="phone2">
                    Phone
                  </label>
                  <VInput type="tel" id="phone2" className="form-control" rules="required|phone" placeholder="+1 (555) 000-0000" />
                  <VError />
                </VGroup>
                <VGroup className="form-group">
                  <label htmlFor="program">
                    Program of Interest
                  </label>
                  <VSelect id="program" className="form-control" rules="required">
                    <option value="">
                      Select a program
                    </option>
                    <option>
                      Web Development
                    </option>
                    <option>
                      Business Management
                    </option>
                    <option>
                      UI/UX Design
                    </option>
                    <option>
                      Data Science
                    </option>
                    <option>
                      Cybersecurity
                    </option>
                    <option>
                      Digital Marketing
                    </option>
                  </VSelect>
                  <VError />
                </VGroup>
                <VGroup className="form-group">
                  <label htmlFor="statement">
                    Personal Statement
                  </label>
                  <VTextarea id="statement" className="form-control" rules="required|minLength:20" placeholder="Tell us why you want to join..." />
                  <VError />
                </VGroup>
                <button type="submit" className="btn btn-accent btn-lg" style={{ width: "100%" }}>
                  Submit Application →
                </button>
              </VForm>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
