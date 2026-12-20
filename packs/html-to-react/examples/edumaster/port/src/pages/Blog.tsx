// From pages/blog.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { useCardClick } from '../site/cards';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Blog - EduMaster","footer":"list","validate":false,"banner":true};

export function Blog() {
  const card = useCardClick();
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Blog
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Blog
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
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
                    Evidence-based methods to maximize retention and academic performance.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Jan 5, 2026"}
                  </span>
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
                    Build a resilient career in a rapidly changing professional landscape.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Dec 28, 2025"}
                  </span>
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 7 min read"}
                  </span>
                </div>
              </R>
              <R as="article" className="card blog-card reveal reveal-delay-1" onClick={card("blog-card")}>
                <div className="card__image">
                  <img src="/Images/Online vs.webp" alt="Online Learning" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Education
                  </span>
                  <h3 className="card__title">
                    Online vs. In-Person Learning
                  </h3>
                  <p className="card__text">
                    Comparing the benefits and challenges of different learning modalities.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Dec 20, 2025"}
                  </span>
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 6 min read"}
                  </span>
                </div>
              </R>
              <R as="article" className="card blog-card reveal reveal-delay-2" onClick={card("blog-card")}>
                <div className="card__image">
                  <img src="/Images/Soft Skills.webp" alt="Soft Skills" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Professional Development
                  </span>
                  <h3 className="card__title">
                    Soft Skills That Employers Value
                  </h3>
                  <p className="card__text">
                    Discover the interpersonal skills that make candidates stand out.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Dec 15, 2025"}
                  </span>
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 5 min read"}
                  </span>
                </div>
              </R>
              <R as="article" className="card blog-card reveal reveal-delay-3" onClick={card("blog-card")}>
                <div className="card__image">
                  <img src="/Images/From Student to Industry.webp" alt="Graduation" loading="lazy" />
                </div>
                <div className="card__body">
                  <span className="card__category">
                    Student Stories
                  </span>
                  <h3 className="card__title">
                    From Student to Industry Leader
                  </h3>
                  <p className="card__text">
                    How our graduates transformed their careers through EduMaster programs.
                  </p>
                </div>
                <div className="card__footer">
                  <span>
                    <Icon name="calendar" className="icon-inline" />
                    {" Dec 10, 2025"}
                  </span>
                  <span>
                    <Icon name="clock" className="icon-inline" />
                    {" 8 min read"}
                  </span>
                </div>
              </R>
            </div>
            <R as="div" className="pagination reveal">
              <span className="active" aria-current="page">
                1
              </span>
              <a href="#" aria-label="Page 2">
                2
              </a>
              <a href="#" aria-label="Page 3">
                3
              </a>
              <a href="#" aria-label="Next page">
                →
              </a>
            </R>
          </div>
        </section>
      </main>
    </Layout>
  );
}
