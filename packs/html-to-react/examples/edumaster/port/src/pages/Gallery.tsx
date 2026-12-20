// From pages/gallery.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';
import { Icon } from '../site/Icon';
import { R } from '../site/Reveal';
import { Layout, type PageSpec } from '../site/Layout';

export const spec: PageSpec = {"title":"Gallery - EduMaster","footer":"list","validate":false,"banner":true};

export function Gallery() {
  return (
    <Layout spec={spec}>
      <main id="main-content">
        <section className="page-banner">
          <div className="container">
            <h1>
              Campus Gallery
            </h1>
            <div className="breadcrumb">
              <Link to="/index.html">
                Home
              </Link>
              <span>
                /
              </span>
              <span>
                Gallery
              </span>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="container">
            <R as="div" className="section-header reveal">
              <span className="subtitle">
                Visual Tour
              </span>
              <h2>
                Explore Our Campus
              </h2>
              <p>
                Take a look at our modern facilities and vibrant learning environment.
              </p>
            </R>
            <div className="gallery__grid">
              <R as="div" className="gallery__item reveal reveal-delay-1">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%232E75B6' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3ELibrary%3C/text%3E%3C/svg%3E" alt="Library" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-2">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%231F3864' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3EComputer Lab%3C/text%3E%3C/svg%3E" alt="Computer Lab" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-3">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%23FF7A45' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3EClassroom%3C/text%3E%3C/svg%3E" alt="Classroom" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-1">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%232CB67D' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3ECampus Grounds%3C/text%3E%3C/svg%3E" alt="Campus Grounds" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-2">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%234A90D9' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3EAuditorium%3C/text%3E%3C/svg%3E" alt="Auditorium" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-3">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%23E8F1FA' width='400' height='300'/%3E%3Ctext fill='%232E75B6' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3EStudent Center%3C/text%3E%3C/svg%3E" alt="Student Center" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-1">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%231F3864' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3EResearch Lab%3C/text%3E%3C/svg%3E" alt="Research Lab" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-2">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%23FF7A45' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3ESports Complex%3C/text%3E%3C/svg%3E" alt="Sports Complex" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
              <R as="div" className="gallery__item reveal reveal-delay-3">
                <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300' viewBox='0 0 400 300'%3E%3Crect fill='%232CB67D' width='400' height='300'/%3E%3Ctext fill='white' font-family='sans-serif' font-size='18' x='50%25' y='50%25' text-anchor='middle'%3ECafeteria%3C/text%3E%3C/svg%3E" alt="Cafeteria" loading="lazy" />
                <div className="gallery__item-overlay">
                  <span>
                    <Icon name="search" />
                  </span>
                </div>
              </R>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
