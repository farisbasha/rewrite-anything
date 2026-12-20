// main.js: a click anywhere on a course, instructor or blog card (not on a link, button, field or form inside it) opens a page,
// chosen from the card's kind and the current address (route.05).
import type { MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

export function useCardClick() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (kind: 'course-card' | 'instructor-card' | 'blog-card') => (e: MouseEvent<HTMLElement>) => {
    const t = e.target as Element;
    if (t.closest('a') || t.closest('button') || t.closest('input') || t.closest('form')) return;
    // 'course-details.html' from pages/ and 'pages/course-details.html' from the root are one address
    if (kind === 'course-card') navigate('/pages/course-details.html');
    else if (kind === 'instructor-card')
      navigate(pathname.endsWith('instructors.html') ? '/pages/instructor-details.html' : '/pages/instructors.html');
    else navigate('/pages/blog-details.html');
  };
}
