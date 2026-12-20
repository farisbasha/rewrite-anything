import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';

// The page files had their elements directly in <body> (header, drawer, main, footer): the application renders there too
// (layout.03).
createRoot(document.body).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
