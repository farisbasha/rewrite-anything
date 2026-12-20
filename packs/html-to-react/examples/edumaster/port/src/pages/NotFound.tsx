// From pages/404.html at the pinned commit: the markup between the header and the footer, element by element (layout.02).
import { Link } from 'react-router';

export const spec = null;

export function NotFound() {
  return (
    <>
      <title>404 - Page Not Found | EduMaster</title>
      <main id="main-content">
        <div className="page-404">
          <div>
            <div className="page-404__number animate-bounceIn">
              404
            </div>
            <h2>
              Page Not Found
            </h2>
            <p>
              Oops! The page you're looking for doesn't exist or has been moved. Let's get you back on track.
            </p>
            <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }}>
              <Link to="/index.html" className="btn btn-primary btn-lg">
                ← Back to Home
              </Link>
              {' '}
              <Link to="/pages/courses.html" className="btn btn-outline btn-lg">
                Browse Courses
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
