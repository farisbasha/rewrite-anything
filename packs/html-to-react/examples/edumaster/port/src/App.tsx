// One route per page file, at the address the file was served at (route.01); no catch-all route (route.08).
import { useLayoutEffect, useRef } from 'react';
import { type Location, Route, Routes, useLocation } from 'react-router';
import { preferredTheme } from './site/Layout';
import { About } from './pages/About';
import { Admissions } from './pages/Admissions';
import { Blog } from './pages/Blog';
import { BlogDetails } from './pages/BlogDetails';
import { Contact } from './pages/Contact';
import { CourseDetails } from './pages/CourseDetails';
import { Courses } from './pages/Courses';
import { EventDetails } from './pages/EventDetails';
import { Events } from './pages/Events';
import { Faq } from './pages/Faq';
import { Gallery } from './pages/Gallery';
import { Home } from './pages/Home';
import { InstructorDetails } from './pages/InstructorDetails';
import { Instructors } from './pages/Instructors';
import { NotFound } from './pages/NotFound';
import { Pricing } from './pages/Pricing';

const NOT_FOUND = '/pages/404.html';

/** A new key for every navigation that would have loaded a new document (route.04); a change of the hash alone is not one. */
function usePageKey(location: Location) {
  const last = useRef(location);
  const n = useRef(0);
  const prev = last.current;
  if (prev.key !== location.key && !(prev.pathname === location.pathname && prev.search === location.search && prev.hash !== location.hash)) n.current++;
  last.current = location;
  return n.current;
}

export function App() {
  const location = useLocation();
  const key = usePageKey(location);
  const notFound = location.pathname === NOT_FOUND;
  // what each page file's own <head> and scripts did on load: 404.html links no responsive.css and loads no theme script
  useLayoutEffect(() => {
    const responsive = document.getElementById('responsive-css') as HTMLLinkElement | null;
    if (responsive) responsive.disabled = notFound;
    if (notFound) document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', preferredTheme());
    window.scrollTo(0, 0);
  }, [key]);
  return (
    <Routes key={key} location={location}>
      <Route path="/" element={<Home />} />
      <Route path="/index.html" element={<Home />} />
      <Route path="/pages/about.html" element={<About />} />
      <Route path="/pages/admissions.html" element={<Admissions />} />
      <Route path="/pages/blog.html" element={<Blog />} />
      <Route path="/pages/blog-details.html" element={<BlogDetails />} />
      <Route path="/pages/contact.html" element={<Contact />} />
      <Route path="/pages/course-details.html" element={<CourseDetails />} />
      <Route path="/pages/courses.html" element={<Courses />} />
      <Route path="/pages/event-details.html" element={<EventDetails />} />
      <Route path="/pages/events.html" element={<Events />} />
      <Route path="/pages/faq.html" element={<Faq />} />
      <Route path="/pages/gallery.html" element={<Gallery />} />
      <Route path="/pages/instructor-details.html" element={<InstructorDetails />} />
      <Route path="/pages/instructors.html" element={<Instructors />} />
      <Route path={NOT_FOUND} element={<NotFound />} />
      <Route path="/pages/pricing.html" element={<Pricing />} />
    </Routes>
  );
}
