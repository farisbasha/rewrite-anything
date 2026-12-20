// From index.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Counter } from '../site/Counter';
import { Icon } from '../site/Icon';
import { ParallaxReveal } from '../site/Parallax';
import { R } from '../site/Reveal';
import { NativeForm } from '../site/forms';
import { useCardClick } from '../site/cards';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"EduMaster - Premier Educational Institution","footer":"home","validate":true,"banner":true};

export function Home() {
  const card = useCardClick();
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="hero" id="home">
          <div className="container">
            <div className="hero__content">
              <R as="div" className="hero__text reveal-left">
                <h1>
                  {"Empower Your Future With "}
                  <span>
                    World-Class
                  </span>
                  {" Education"}
                </h1>
                <p>
                  Join thousands of successful graduates who transformed their careers through our innovative programs, expert instructors, and cutting-edge curriculum.
                </p>
                <NativeForm action="/pages/courses.html" className="hero__search">
                  <input type="text" name="search" placeholder="Search courses..." aria-label="Search courses" />
                  {' '}
                  <button type="submit">
                    Search
                  </button>
                </NativeForm>
                <div className="hero__buttons">
                  <Link to="/pages/courses.html" className="btn btn-accent btn-lg">
                    Explore Courses
                  </Link>
                  {' '}
                  <Link to="/pages/about.html" className="btn btn-white btn-lg">
                    Learn More
                  </Link>
                </div>
                <div className="hero__stats">
                  <div className="hero__stat">
                    <h4>
                      25k+
                    </h4>
                    <p>
                      Students
                    </p>
                  </div>
                  <div className="hero__stat">
                    <h4>
                      500+
                    </h4>
                    <p>
                      Courses
                    </p>
                  </div>
                  <div className="hero__stat">
                    <h4>
                      150+
                    </h4>
                    <p>
                      Faculty
                    </p>
                  </div>
                </div>
              </R>
              <ParallaxReveal className="hero__image reveal-right" speed={0.15}>
                <div className="hero__image-placeholder">
                  <img src="/Images/students.webp" alt="Happy university students studying together on campus" loading="eager" />
                </div>
              </ParallaxReveal>
            </div>
          </div>
        </section>
        <section className="section" id="about">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                About EduMaster
              </span>
              <h2>
                Shaping Leaders of Tomorrow Since 1995
              </h2>
            </R>
            <div className="about__grid">
              <R as="div" className="about__image-placeholder reveal-left">
                <img src="/Images/building.avif" alt="Modern university campus building" loading="eager" />
              </R>
              <R as="div" className="about__text reveal-right">
                <p>
                  EduMaster is more than an institution — it's a community dedicated to academic excellence, personal growth, and professional success. With three decades of experience, we've refined our approach to deliver education that truly makes a difference.
                </p>
                <p>
                  Our programs blend theoretical knowledge with practical application, ensuring our graduates are ready to excel from day one in their chosen fields.
                </p>
                <div className="about__features">
                  <div className="about__feature">
                    <span className="about__feature-icon" aria-hidden="true">
                      ✓
                    </span>
                    {' '}
                    <span>
                      Accredited Programs
                    </span>
                  </div>
                  <div className="about__feature">
                    <span className="about__feature-icon" aria-hidden="true">
                      ✓
                    </span>
                    {' '}
                    <span>
                      Industry Partnerships
                    </span>
                  </div>
                  <div className="about__feature">
                    <span className="about__feature-icon" aria-hidden="true">
                      ✓
                    </span>
                    {' '}
                    <span>
                      Modern Facilities
                    </span>
                  </div>
                  <div className="about__feature">
                    <span className="about__feature-icon" aria-hidden="true">
                      ✓
                    </span>
                    {' '}
                    <span>
                      Career Support
                    </span>
                  </div>
                </div>
                <Link to="/pages/about.html" className="btn btn-primary" style={{ marginTop: "24px" }}>
                  Discover More
                </Link>
              </R>
            </div>
          </div>
        </section>
        <section className="section-sm" style={{ background: "var(--color-surface)", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }}>
          <div className="container">
            <div className="stats-grid">
              <R as="div" className="stat-item reveal reveal-delay-1">
                <Counter className="stat-number" count={25000} suffix="+" />
                <p className="stat-label">
                  Students Worldwide
                </p>
              </R>
              <R as="div" className="stat-item reveal reveal-delay-2">
                <Counter className="stat-number" count={500} suffix="+" />
                <p className="stat-label">
                  Course Offerings
                </p>
              </R>
              <R as="div" className="stat-item reveal reveal-delay-3">
                <Counter className="stat-number" count={150} suffix="+" />
                <p className="stat-label">
                  Expert Faculty
                </p>
              </R>
              <R as="div" className="stat-item reveal reveal-delay-4">
                <Counter className="stat-number" count={30} />
                <p className="stat-label">
                  Years of Excellence
                </p>
              </R>
            </div>
          </div>
        </section>
        <section className="section" id="courses">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Popular Courses
              </span>
              <h2>
                Explore Our Featured Programs
              </h2>
              <p>
                Discover courses designed by industry experts to give you the skills you need to succeed in today's competitive landscape.
              </p>
            </R>
            <div className="courses-grid">
              <R as="article" className="card course-card reveal reveal-delay-1" data-filter-item="technology" onClick={card("course-card")}>
                <div className="card__image">
                  <img src="/Images/course-web-development.jpg" alt="Web Development" loading="lazy" />
                  {' '}
                  <span className="card__badge">
                    Popular
                  </span>
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Technology
                  </span>
                  <h3 className="card__title">
                    Full-Stack Web Development
                  </h3>
                  <p className="card__text">
                    Master HTML, CSS, JavaScript, and modern frameworks. Build responsive, production-ready applications from scratch.
                  </p>
                </div>
                <div className="card__footer">
                  <span className="rating" aria-label="Rating: 4.9 out of 5 stars">
                    {"★★★★★ "}
                    <span style={{ color: "var(--color-text-muted)" }} aria-hidden="true">
                      (4.9)
                    </span>
                  </span>
                  {' '}
                  <span className="price">
                    $299
                  </span>
                </div>
              </R>
              <R as="article" className="card course-card reveal reveal-delay-2" data-filter-item="business" onClick={card("course-card")}>
                <div className="card__image">
                  <img src="/Images/course-business-management..jpg" alt="Business Management" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Business
                  </span>
                  <h3 className="card__title">
                    Strategic Business Management
                  </h3>
                  <p className="card__text">
                    Learn strategic planning, organizational leadership, and financial management to lead modern enterprises.
                  </p>
                </div>
                <div className="card__footer">
                  <span className="rating" aria-label="Rating: 4.8 out of 5 stars">
                    {"★★★★★ "}
                    <span style={{ color: "var(--color-text-muted)" }} aria-hidden="true">
                      (4.8)
                    </span>
                  </span>
                  {' '}
                  <span className="price">
                    $349
                  </span>
                </div>
              </R>
              <R as="article" className="card course-card reveal reveal-delay-3" data-filter-item="design" onClick={card("course-card")}>
                <div className="card__image">
                  <img src="/Images/course-ui-ux-design.jpg" alt="UI/UX Design" loading="lazy" />
                  {' '}
                  <span className="card__badge">
                    New
                  </span>
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Design
                  </span>
                  <h3 className="card__title">
                    UI/UX Design Masterclass
                  </h3>
                  <p className="card__text">
                    Create intuitive, beautiful user interfaces. Master Figma, design systems, and user research methodologies.
                  </p>
                </div>
                <div className="card__footer">
                  <span className="rating" aria-label="Rating: 4.7 out of 5 stars">
                    {"★★★★★ "}
                    <span style={{ color: "var(--color-text-muted)" }} aria-hidden="true">
                      (4.7)
                    </span>
                  </span>
                  {' '}
                  <span className="price">
                    $249
                  </span>
                </div>
              </R>
            </div>
            <R as="div" style={{ textAlign: "center", marginTop: "var(--space-2xl)" }} className="reveal">
              <Link to="/pages/courses.html" className="btn btn-outline btn-lg">
                View All Courses →
              </Link>
            </R>
          </div>
        </section>
        <section className="section" id="instructors" style={{ background: "var(--color-surface)" }}>
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Expert Instructors
              </span>
              <h2>
                Learn From Industry Leaders
              </h2>
              <p>
                Our faculty brings decades of real-world experience to the classroom, ensuring you learn practical skills that matter.
              </p>
            </R>
            <div className="instructors-grid">
              <R as="article" className="card instructor-card reveal reveal-delay-1" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Dr. Sarah Johnson.webp" alt="Dr. Sarah Johnson" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Dr. Sarah Johnson
                  </h3>
                  <p className="card__role">
                    Professor of Computer Science
                  </p>
                  <p className="card__desc">
                    Expert in artificial intelligence and machine learning with 15+ years of academic research.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      <span aria-hidden="true">
                        in
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Twitter">
                      <span aria-hidden="true">
                        𝕏
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Website">
                      <span aria-hidden="true">
                        🌐
                      </span>
                    </a>
                  </div>
                </div>
              </R>
              <R as="article" className="card instructor-card reveal reveal-delay-2" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Prof. Michael Chen.webp" alt="Prof. Michael Chen" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Prof. Michael Chen
                  </h3>
                  <p className="card__role">
                    Head of Business Studies
                  </p>
                  <p className="card__desc">
                    Former corporate strategist specializing in organizational leadership and business growth.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      <span aria-hidden="true">
                        in
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Twitter">
                      <span aria-hidden="true">
                        𝕏
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Website">
                      <span aria-hidden="true">
                        🌐
                      </span>
                    </a>
                  </div>
                </div>
              </R>
              <R as="article" className="card instructor-card reveal reveal-delay-3" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Dr. Emily Rodriguez.webp" alt="Dr. Emily Rodriguez" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Dr. Emily Rodriguez
                  </h3>
                  <p className="card__role">
                    Lead Design Instructor
                  </p>
                  <p className="card__desc">
                    Creative director focused on user experience design, branding, and digital innovation.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      <span aria-hidden="true">
                        in
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Twitter">
                      <span aria-hidden="true">
                        𝕏
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Website">
                      <span aria-hidden="true">
                        🌐
                      </span>
                    </a>
                  </div>
                </div>
              </R>
              <R as="article" className="card instructor-card reveal reveal-delay-4" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Dr. David Kim.webp" alt="Dr. David Kim" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Dr. David Kim
                  </h3>
                  <p className="card__role">
                    Data Science Researcher
                  </p>
                  <p className="card__desc">
                    Data scientist specializing in statistical analysis, predictive modeling, and big data.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      <span aria-hidden="true">
                        in
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Twitter">
                      <span aria-hidden="true">
                        𝕏
                      </span>
                    </a>
                    {' '}
                    <a href="#" aria-label="Website">
                      <span aria-hidden="true">
                        🌐
                      </span>
                    </a>
                  </div>
                </div>
              </R>
            </div>
            <R as="div" style={{ textAlign: "center", marginTop: "var(--space-2xl)" }} className="reveal">
              <Link to="/pages/instructors.html" className="btn btn-outline btn-lg">
                Meet All Instructors →
              </Link>
            </R>
          </div>
        </section>
        <section className="section" id="admission">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Admission Process
              </span>
              <h2>
                Start Your Journey Today
              </h2>
              <p>
                Our streamlined admission process makes it easy to begin your educational journey with EduMaster.
              </p>
            </R>
            <div className="admission__grid">
              <R as="div" className="admission__steps reveal-left">
                <div className="admission-step">
                  <div className="admission-step__number">
                    1
                  </div>
                  <div className="admission-step__content">
                    <h4>
                      Choose Your Program
                    </h4>
                    <p>
                      Browse our catalog of 500+ courses and select the program that aligns with your goals.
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
                      Complete our online application form with your academic background and personal statement.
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
                      Meet with our admissions team to discuss your aspirations and pathway to success.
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
                      Once accepted, complete enrollment and start your learning journey with full support.
                    </p>
                  </div>
                </div>
              </R>
              <R as="div" className="admission__cta reveal-right">
                <h3>
                  Ready to Take the Next Step?
                </h3>
                <p>
                  Applications are now open for the upcoming semester. Limited seats available — apply early to secure your spot.
                </p>
                <Link to="/pages/admissions.html" className="btn btn-accent btn-lg">
                  Apply Now →
                </Link>
              </R>
            </div>
          </div>
        </section>
        <section className="section" id="events" style={{ background: "var(--color-surface)" }}>
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Upcoming Events
              </span>
              <h2>
                Join Our Learning Community
              </h2>
              <p>
                Participate in workshops, webinars, and networking events designed to enhance your learning experience.
              </p>
            </R>
            <div className="events-grid">
              <R as="article" className="card event-card reveal reveal-delay-1">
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
                    An intensive hands-on workshop exploring the latest in artificial intelligence and ML applications.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="map-pin" className="icon-inline" />
                    {" Main Campus, Hall A"}
                  </span>
                  {' '}
                  <Link to="/pages/event-details.html" className="btn btn-outline btn-sm">
                    Register
                  </Link>
                </div>
              </R>
              <R as="article" className="card event-card reveal reveal-delay-2">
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
                    Industry leaders share insights on building a successful career in the technology sector.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="laptop" className="icon-inline" />
                    {" Online (Zoom)"}
                  </span>
                  {' '}
                  <Link to="/pages/event-details.html" className="btn btn-outline btn-sm">
                    Register
                  </Link>
                </div>
              </R>
            </div>
          </div>
        </section>
        <section className="section" id="gallery">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Campus Gallery
              </span>
              <h2>
                Explore Our Campus Life
              </h2>
              <p>
                Take a visual tour of our state-of-the-art facilities, vibrant student community, and inspiring learning environments.
              </p>
            </R>
            <div className="gallery__grid">
              <R as="div" className="gallery__item reveal reveal-delay-1">
                <img src="/Images/Library.webp" alt="Library" loading="lazy" />
                <div className="gallery__item-overlay">
                  <Icon name="search" />
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-2">
                <img src="/Images/Research Lab.webp" alt="Lab" loading="lazy" />
                <div className="gallery__item-overlay">
                  <Icon name="search" />
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-3">
                <img src="/Images/Classroom.webp" alt="Classroom" loading="lazy" />
                <div className="gallery__item-overlay">
                  <Icon name="search" />
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-1">
                <img src="/Images/Campus.jpg" alt="Campus" loading="lazy" />
                <div className="gallery__item-overlay">
                  <Icon name="search" />
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-2">
                <img src="/Images/Auditorium.webp" alt="Auditorium" loading="lazy" />
                <div className="gallery__item-overlay">
                  <Icon name="search" />
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-3">
                <img src="/Images/Student Lounge.jpg" alt="Student Lounge" loading="lazy" />
                <div className="gallery__item-overlay">
                  <Icon name="search" />
                </div>
              </R>
            </div>
          </div>
        </section>
        <section className="section" id="blog" style={{ background: "var(--color-surface)" }}>
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Latest Articles
              </span>
              <h2>
                Insights & Resources
              </h2>
              <p>
                Stay informed with the latest trends, tips, and stories from our community of educators and learners.
              </p>
            </R>
            <div className="blog-grid">
              <R as="article" className="card blog-card reveal reveal-delay-1" onClick={card("blog-card")}>
                <div className="card__image">
                  <img src="/Images/The Future of EdTech.webp" alt="EdTech Trends" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Technology
                  </span>
                  <h3 className="card__title">
                    The Future of EdTech: 2026 Trends
                  </h3>
                  <p className="card__text">
                    Explore how AI and VR are transforming educational experiences worldwide.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Jan 10, 2026"}
                  </span>
                  {' '}
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 5 min read"}
                  </span>
                </div>
              </R>
              <R as="article" className="card blog-card reveal reveal-delay-2" onClick={card("blog-card")}>
                <div className="card__image">
                  <img src="/Images/10 Study Techniques.webp" alt="Study Tips" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Learning
                  </span>
                  <h3 className="card__title">
                    10 Study Techniques That Work
                  </h3>
                  <p className="card__text">
                    Evidence-based methods to maximize retention and boost academic performance.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Jan 5, 2026"}
                  </span>
                  {' '}
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 4 min read"}
                  </span>
                </div>
              </R>
              <R as="article" className="card blog-card reveal reveal-delay-3" onClick={card("blog-card")}>
                <div className="card__image">
                  <img src="/Images/Navigating Your Career.webp" alt="Career Guide" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Career
                  </span>
                  <h3 className="card__title">
                    Navigating Your Career in 2026
                  </h3>
                  <p className="card__text">
                    A comprehensive guide to building a resilient career in a rapidly changing world.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Dec 28, 2025"}
                  </span>
                  {' '}
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 7 min read"}
                  </span>
                </div>
              </R>
            </div>
            <R as="div" style={{ textAlign: "center", marginTop: "var(--space-2xl)" }} className="reveal">
              <Link to="/pages/blog.html" className="btn btn-outline btn-lg">
                Read All Articles →
              </Link>
            </R>
          </div>
        </section>
        <section className="section" id="contact-cta">
          <div className="container">
            <R as="div" className="cta-card reveal">
              <div className="cta-card__content">
                <h2>
                  Need Help? Contact Our Team
                </h2>
                <p>
                  Our admissions team and support staff are ready to answer your questions and help you choose the right path for your goals.
                </p>
              </div>
              <div className="cta-card__action">
                <Link to="/pages/contact.html" className="btn btn-accent btn-lg">
                  Contact Us
                </Link>
              </div>
            </R>
          </div>
        </section>
      </main>
    </Layout>
  );
}
