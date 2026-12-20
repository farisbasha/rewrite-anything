// From pages/about.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"About Us - EduMaster","footer":"about","validate":true,"banner":true};

export function About() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              About Us
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                About Us
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <div className="about__grid">
              <R as="div" className="about__image-placeholder reveal-left">
                <img src="/pages/library.png" alt="EduMaster campus library interior with study tables and bookshelves" />
              </R>
              <R as="div" className="about__text reveal-right">
                <span className="subtitle">
                  Our Story
                </span>
                <h2>
                  Three Decades of Educational Excellence
                </h2>
                <p>
                  Founded in 1995, EduMaster began with a simple mission: to make quality education accessible to everyone, everywhere. What started as a small institution with just 50 students has grown into a global learning community of over 25,000 learners.
                </p>
                <p>
                  Our commitment to innovation, academic rigor, and student success has earned us recognition as one of the top educational institutions in the country. We continuously evolve our curriculum to meet the demands of a changing world.
                </p>
                <p>
                  At EduMaster, we believe education extends beyond the classroom. Through innovative learning methods, industry-relevant programs, and strong academic support, we empower students to develop critical thinking, leadership skills, and real-world expertise. Our commitment to excellence ensures that every learner is equipped with the knowledge, confidence, and practical experience needed to thrive in an ever-evolving global landscape.
                </p>
              </R>
            </div>
          </div>
        </section>
        <section className="section" style={{ background: "var(--color-surface)" }}>
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                OUR VALUES
              </span>
              <h2>
                What Drives Us
              </h2>
              <p>
                Core principles that guide everything we do at EduMaster.
              </p>
            </R>
            <div className="about-values__grid">
              <R as="div" className="card about-values__card reveal reveal-delay-1">
                <div className="about-values__icon">
                  <Icon name="award" />
                </div>
                <h3>
                  Excellence
                </h3>
                <p className="about-values__text">
                  We hold ourselves to the highest standards in teaching, curriculum design, and student support.
                </p>
              </R>
              <R as="div" className="card about-values__card reveal reveal-delay-2">
                <div className="about-values__icon">
                  <Icon name="lightbulb" />
                </div>
                <h3>
                  Innovation
                </h3>
                <p className="about-values__text">
                  We embrace new technologies and methodologies to deliver cutting-edge learning experiences.
                </p>
              </R>
              <R as="div" className="card about-values__card reveal reveal-delay-3">
                <div className="about-values__icon">
                  <Icon name="users" />
                </div>
                <h3>
                  Community
                </h3>
                <p className="about-values__text">
                  We foster an inclusive, collaborative environment where every student feels supported and valued.
                </p>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
