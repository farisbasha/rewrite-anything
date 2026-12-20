// From pages/instructor-details.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Dr. Sarah Johnson - EduMaster","footer":"detail","validate":false,"banner":true};

export function InstructorDetails() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Instructor Details
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <Link to="/pages/instructors.html">
                Instructors
              </Link>
              <span>
                /
              </span>
              <span>
                Dr. Sarah Johnson
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: "48px", alignItems: "start" }}>
              <R as="div" className="reveal-left" style={{ textAlign: "center" }}>
                <div style={{ width: "180px", height: "180px", borderRadius: "50%", overflow: "hidden", margin: "0 auto 20px", background: "var(--color-primary-lighter)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Ccircle fill='%23E8F1FA' cx='90' cy='90' r='90'/%3E%3Ctext fill='%232E75B6' font-family='sans-serif' font-size='48' x='50%25' y='50%25' text-anchor='middle' dy='.3em'%3ESJ%3C/text%3E%3C/svg%3E" alt="Dr. Sarah Johnson" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <h3>
                  Dr. Sarah Johnson
                </h3>
                <p style={{ color: "var(--color-primary)", fontWeight: "500" }}>
                  Professor of Computer Science
                </p>
                <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "16px" }}>
                  <a href="#" aria-label="LinkedIn" style={{ width: "40px", height: "40px", borderRadius: "50%", background: "var(--color-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    in
                  </a>
                  {' '}
                  <a href="#" aria-label="Twitter/X" style={{ width: "40px", height: "40px", borderRadius: "50%", background: "var(--color-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    𝕏
                  </a>
                  {' '}
                  <a href="#" aria-label="Website" style={{ width: "40px", height: "40px", borderRadius: "50%", background: "var(--color-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    🌐
                  </a>
                </div>
                <div style={{ marginTop: "24px", textAlign: "left" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--color-border)" }}>
                    <span style={{ color: "var(--color-text-muted)" }}>
                      Experience
                    </span>
                    <span style={{ fontWeight: "600" }}>
                      15+ Years
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--color-border)" }}>
                    <span style={{ color: "var(--color-text-muted)" }}>
                      Students
                    </span>
                    <span style={{ fontWeight: "600" }}>
                      12,000+
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--color-border)" }}>
                    <span style={{ color: "var(--color-text-muted)" }}>
                      Rating
                    </span>
                    <span style={{ fontWeight: "600" }}>
                      ★★★★★ 4.9
                    </span>
                  </div>
                </div>
              </R>
              <R as="div" className="reveal-right">
                <h2 style={{ marginBottom: "16px" }}>
                  About Dr. Sarah Johnson
                </h2>
                <p style={{ color: "var(--color-text-muted)", lineHeight: "1.8", marginBottom: "16px" }}>
                  Dr. Sarah Johnson is a renowned computer scientist and educator with over 15 years of experience in both academia and industry. She holds a Ph.D. in Computer Science from MIT and has worked at leading tech companies including Google and Microsoft before transitioning to full-time education.
                </p>
                <p style={{ color: "var(--color-text-muted)", lineHeight: "1.8", marginBottom: "32px" }}>
                  Her teaching philosophy centers on practical, project-based learning. She believes the best way to learn programming is by building real applications, and her courses reflect this hands-on approach. Dr. Johnson has mentored thousands of students, many of whom have gone on to successful careers at top tech companies.
                </p>
                <h3 style={{ marginBottom: "16px" }}>
                  Courses Taught
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div className="card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <strong>
                        Full-Stack Web Development
                      </strong>
                      <br />
                      <span style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
                        12 weeks · 48 lessons
                      </span>
                    </div>
                    <Link to="/pages/course-details.html" className="btn btn-outline btn-sm">
                      View Course
                    </Link>
                  </div>
                  <div className="card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <strong>
                        Advanced JavaScript & React
                      </strong>
                      <br />
                      <span style={{ color: "var(--color-text-muted)", fontSize: "0.85rem" }}>
                        8 weeks · 32 lessons
                      </span>
                    </div>
                    <Link to="/pages/course-details.html" className="btn btn-outline btn-sm">
                      View Course
                    </Link>
                  </div>
                </div>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
