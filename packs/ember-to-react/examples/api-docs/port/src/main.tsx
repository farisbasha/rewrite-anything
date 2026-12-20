import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { initializeShiki } from './lib/markdown';
import { router } from './router';

// Ember renders into <body>: so does the port (no wrapper element around the page). Shiki is ready before the first render, as
// the original's initializer defers readiness for it (tpl.10).
initializeShiki().then(() => createRoot(document.body).render(<RouterProvider router={router} />));
