// From pages/course-details.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Full-Stack Web Development - EduMaster","footer":"detail","validate":false,"banner":true};

export function CourseDetails() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Full-Stack Web Development
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <Link to="/pages/courses.html">
                Courses
              </Link>
              <span>
                /
              </span>
              <span>
                Full-Stack Web Development
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "48px" }}>
              <R as="div" className="reveal-left">
                <div className="card__image" style={{ aspectRatio: "16/9", borderRadius: "16px", overflow: "hidden", marginBottom: "24px" }}>
                  <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect fill='%232E75B6' width='800' height='450'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='28' x='50%25' y='50%25' text-anchor='middle'%3EWeb Development%3C/text%3E%3C/svg%3E" alt="Web Development" loading="lazy" />
                </div>
                <span className="card__category" style={{ marginBottom: "8px" }}>
                  Technology
                </span>
                <h2 style={{ marginBottom: "16px" }}>
                  Full-Stack Web Development
                </h2>
                <div style={{ display: "flex", gap: "24px", marginBottom: "24px", flexWrap: "wrap" }}>
                  <span>
                    ★★★★★ 4.9 (2,340 reviews)
                  </span>
                  <span>
                    <Icon name="users" className="icon-inline" />
                    {" 5,820 students"}
                  </span>
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 12 weeks"}
                  </span>
                  <span>
                    <Icon name="book-open" className="icon-inline" />
                    {" 48 lessons"}
                  </span>
                </div>
                <p style={{ color: "var(--color-text-muted)", marginBottom: "24px", lineHeight: "1.8" }}>
                  Master the complete web development stack from front-end to back-end. This comprehensive course covers HTML5, CSS3, JavaScript ES6+, React, Node.js, Express, and MongoDB. You'll build real-world projects, learn industry best practices, and graduate with a portfolio that impresses employers.
                </p>
                <h3 style={{ marginBottom: "16px" }}>
                  What You'll Learn
                </h3>
                <ul style={{ listStyle: "disc", paddingLeft: "20px", color: "var(--color-text-muted)", lineHeight: "2" }}>
                  <li>
                    Build responsive websites with HTML5, CSS3 & Tailwind CSS
                  </li>
                  <li>
                    Master JavaScript ES6+ and React fundamentals
                  </li>
                  <li>
                    Create RESTful APIs with Node.js and Express
                  </li>
                  <li>
                    Work with MongoDB and database design
                  </li>
                  <li>
                    Deploy applications to cloud platforms
                  </li>
                  <li>
                    Implement authentication and security best practices
                  </li>
                </ul>
              </R>
              <R as="div" className="reveal-right">
                <div className="card" style={{ padding: "32px", position: "sticky", top: "88px" }}>
                  <div style={{ fontSize: "2.5rem", fontWeight: "700", color: "var(--color-primary-dark)", marginBottom: "4px" }}>
                    $299
                  </div>
                  <p style={{ color: "var(--color-text-muted)", marginBottom: "24px" }}>
                    One-time payment · Lifetime access
                  </p>
                  <Link to="/pages/admissions.html" className="btn btn-accent btn-lg" style={{ width: "100%", marginBottom: "12px" }}>
                    Enroll Now
                  </Link>
                  {' '}
                  <Link to="/pages/courses.html" className="btn btn-outline btn-lg" style={{ width: "100%", marginBottom: "24px" }}>
                    Back to Courses
                  </Link>
                  <hr style={{ borderColor: "var(--color-border)", marginBottom: "24px" }} />
                  <h4 style={{ marginBottom: "16px" }}>
                    Course Includes
                  </h4>
                  <ul style={{ lineHeight: "2.5", color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
                    <li>
                      📹 48 hours of video
                    </li>
                    <li>
                      📝 12 coding exercises
                    </li>
                    <li>
                      🏗️ 5 real-world projects
                    </li>
                    <li>
                      📜 Certificate of completion
                    </li>
                    <li>
                      💬 Community access
                    </li>
                    <li>
                      🔄 Lifetime updates
                    </li>
                  </ul>
                </div>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
