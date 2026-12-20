// From pages/instructors.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { R } from '../site/Reveal';
import { useCardClick } from '../site/cards';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Instructors - EduMaster","footer":"list","validate":false,"banner":true};

export function Instructors() {
  const card = useCardClick();
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Our Instructors
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Instructors
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Expert Faculty
              </span>
              <h2>
                Learn From the Best
              </h2>
              <p>
                Our instructors bring decades of real-world experience and a passion for teaching.
              </p>
            </R>
            <div className="instructors-grid">
              <R as="div" className="card instructor-card reveal reveal-delay-1" data-search-item="Sarah Johnson Computer Science Professor" onClick={card("instructor-card")}>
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
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-2" data-search-item="Michael Chen Business Studies" onClick={card("instructor-card")}>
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
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-3" data-search-item="Emily Rodriguez Design" onClick={card("instructor-card")}>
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
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-4" data-search-item="David Kim Data Science" onClick={card("instructor-card")}>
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
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-1" data-search-item="Lisa Thompson Marketing" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Prof. Lisa Thompson.webp" alt="Prof. Lisa Thompson" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Prof. Lisa Thompson
                  </h3>
                  <p className="card__role">
                    Digital Marketing Expert
                  </p>
                  <p className="card__desc">
                    Passionate marketer specializing in growth hacking, SEO, and social media analytics.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-2" data-search-item="James Wilson Cybersecurity" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Dr. James Wilson.webp" alt="Dr. James Wilson" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Dr. James Wilson
                  </h3>
                  <p className="card__role">
                    Cybersecurity Specialist
                  </p>
                  <p className="card__desc">
                    Security consultant specializing in threat intelligence, network defense, and cryptography.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-3" data-search-item="Anna Martinez AI" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Dr. Anna Martinez.webp" alt="Dr. Anna Martinez" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Dr. Anna Martinez
                  </h3>
                  <p className="card__role">
                    AI Research Lead
                  </p>
                  <p className="card__desc">
                    Researcher focused on natural language processing, computer vision, and neural networks.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
                  </div>
                </div>
              </R>
              <R as="div" className="card instructor-card reveal reveal-delay-4" data-search-item="Robert Taylor Graphic Design" onClick={card("instructor-card")}>
                <div className="card__image">
                  <img src="/Images/Robert Taylo.webp" alt="Robert Taylor" loading="lazy" />
                </div>
                <div className="card__body">
                  <h3 className="card__title">
                    Robert Taylor
                  </h3>
                  <p className="card__role">
                    Creative Design Director
                  </p>
                  <p className="card__desc">
                    Award-winning visual designer with a focus on web layout and interactive user interfaces.
                  </p>
                  <div className="card__socials">
                    <a href="#" aria-label="LinkedIn">
                      in
                    </a>
                    <a href="#" aria-label="Twitter/X">
                      𝕏
                    </a>
                    <a href="#" aria-label="Website">
                      🌐
                    </a>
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
