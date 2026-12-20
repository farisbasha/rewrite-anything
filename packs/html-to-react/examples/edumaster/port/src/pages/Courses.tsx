// From pages/courses.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { FilterButton, FilterItem, SearchButton, SearchInput } from '../site/Filter';
import { R } from '../site/Reveal';
import { useCardClick } from '../site/cards';
import { FilterScope } from '../site/Filter';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Courses - EduMaster","footer":"list","validate":false,"banner":true};

export function Courses() {
  const card = useCardClick();
  return (
    <Layout spec={spec}>
      <FilterScope>
        <main id="main-content">
          <section className="page-banner">
            <div className="container">
              <h1>
                Our Courses
              </h1>
              <div className="breadcrumb">
                <Link to="/index.html">
                  Home
                </Link>
                <span>
                  /
                </span>
                <span>
                  Courses
                </span>
              </div>
            </div>
          </section>
          <section className="section">
            <div className="container">
              <R as="div" style={{ maxWidth: "500px", margin: "0 auto 32px", display: "flex", gap: "12px" }} className="reveal">
                <SearchInput className="form-control" placeholder="Search courses..." aria-label="Search courses" style={{ padding: "14px 20px", borderRadius: "32px", flex: "1" }} />
                {' '}
                <SearchButton className="btn btn-primary" style={{ padding: "0 28px", borderRadius: "32px" }}>
                  Search
                </SearchButton>
              </R>
              <R as="div" className="filters reveal" data-filter-group="">
                <FilterButton filter="all" className="filter-btn filter-btn--active">
                  All
                </FilterButton>
                {' '}
                <FilterButton filter="technology" className="filter-btn">
                  Technology
                </FilterButton>
                {' '}
                <FilterButton filter="business" className="filter-btn">
                  Business
                </FilterButton>
                {' '}
                <FilterButton filter="design" className="filter-btn">
                  Design
                </FilterButton>
                {' '}
                <FilterButton filter="science" className="filter-btn">
                  Science
                </FilterButton>
              </R>
              <div className="courses-grid">
                <FilterItem index={0} category="technology" text="Full-Stack Web Development HTML CSS JavaScript" render={(style) => (
                    <article className="card course-card" data-filter-item="technology" data-search-item="Full-Stack Web Development HTML CSS JavaScript" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Web Development.webp" alt="Web Development" loading="lazy" />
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
                          Master modern front-end and back-end technologies to build complete web applications.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.9)
                        </span>
                        <span className="price">
                          $299
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={1} category="technology" text="Cybersecurity Network Security Ethical Hacking" render={(style) => (
                    <article className="card course-card" data-filter-item="technology" data-search-item="Cybersecurity Network Security Ethical Hacking" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Cybersecurity.webp" alt="Cybersecurity" loading="lazy" />
                        <span className="card__badge">
                          Trending
                        </span>
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Technology
                        </span>
                        <h3 className="card__title">
                          Cybersecurity Fundamentals
                        </h3>
                        <p className="card__text">
                          Learn to protect systems, networks, and data from digital attacks and security breaches.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.8)
                        </span>
                        <span className="price">
                          $329
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={2} category="technology" text="Mobile App Development iOS Android React Native" render={(style) => (
                    <article className="card course-card" data-filter-item="technology" data-search-item="Mobile App Development iOS Android React Native" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Mobile Development.webp" alt="Mobile Development" loading="lazy" />
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Technology
                        </span>
                        <h3 className="card__title">
                          Mobile App Development
                        </h3>
                        <p className="card__text">
                          Build cross-platform mobile applications using React Native and modern development practices.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.7)
                        </span>
                        <span className="price">
                          $349
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={3} category="business" text="Strategic Business Management Leadership" render={(style) => (
                    <article className="card course-card" data-filter-item="business" data-search-item="Strategic Business Management Leadership" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Business Management.webp" alt="Business Management" loading="lazy" />
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Business
                        </span>
                        <h3 className="card__title">
                          Strategic Business Management
                        </h3>
                        <p className="card__text">
                          Develop leadership skills and strategic thinking to manage modern organizations effectively.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.8)
                        </span>
                        <span className="price">
                          $349
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={4} category="business" text="Digital Marketing SEO Social Media" render={(style) => (
                    <article className="card course-card" data-filter-item="business" data-search-item="Digital Marketing SEO Social Media" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Digital Marketing.webp" alt="Digital Marketing" loading="lazy" />
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Business
                        </span>
                        <h3 className="card__title">
                          Digital Marketing Strategy
                        </h3>
                        <p className="card__text">
                          Master SEO, social media, and paid advertising to build successful digital marketing campaigns.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.6)
                        </span>
                        <span className="price">
                          $279
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={5} category="design" text="UI/UX Design Figma User Interface" render={(style) => (
                    <article className="card course-card" data-filter-item="design" data-search-item="UI/UX Design Figma User Interface" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/UI.webp" alt="UI/UX Design" loading="lazy" />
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
                          Create beautiful, intuitive interfaces with Figma and learn user-centered design principles.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.7)
                        </span>
                        <span className="price">
                          $249
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={6} category="design" text="Graphic Design Adobe Illustrator Branding" render={(style) => (
                    <article className="card course-card" data-filter-item="design" data-search-item="Graphic Design Adobe Illustrator Branding" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Graphic Design.webp" alt="Graphic Design" loading="lazy" />
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Design
                        </span>
                        <h3 className="card__title">
                          Graphic Design Professional
                        </h3>
                        <p className="card__text">
                          Learn typography, color theory, and layout design to create stunning visual content.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.5)
                        </span>
                        <span className="price">
                          $229
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={7} category="science" text="Data Science Machine Learning Python" render={(style) => (
                    <article className="card course-card" data-filter-item="science" data-search-item="Data Science Machine Learning Python" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Data Science.webp" alt="Data Science" loading="lazy" />
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Science
                        </span>
                        <h3 className="card__title">
                          Data Science & Machine Learning
                        </h3>
                        <p className="card__text">
                          Dive into Python, statistics, and ML to extract insights from complex data.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.9)
                        </span>
                        <span className="price">
                          $399
                        </span>
                      </div>
                    </article>
                  )} />
                <FilterItem index={8} category="science" text="Artificial Intelligence Deep Learning Neural Networks" render={(style) => (
                    <article className="card course-card" data-filter-item="science" data-search-item="Artificial Intelligence Deep Learning Neural Networks" style={style} onClick={card("course-card")}>
                      <div className="card__image">
                        <img src="/Images/Artificial Intelligence.webp" alt="Artificial Intelligence" loading="lazy" />
                      </div>
                      <div className="card__body">
                        <span className="card__category">
                          Science
                        </span>
                        <h3 className="card__title">
                          Artificial Intelligence Deep Dive
                        </h3>
                        <p className="card__text">
                          Explore neural networks, deep learning, and natural language processing foundations.
                        </p>
                      </div>
                      <div className="card__footer">
                        <span className="rating">
                          ★★★★★ (4.8)
                        </span>
                        <span className="price">
                          $449
                        </span>
                      </div>
                    </article>
                  )} />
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
      </FilterScope>
    </Layout>
  );
}
