// The one line the original's build adds to main.jsx: every request goes to the API address baked in at build time
// (the original relies on Vite's dev proxy for `api/...`; a built folder has none).
import axios from 'axios';

axios.defaults.baseURL = `${import.meta.env.VITE_WEB_PROOF_API ?? 'http://127.0.0.1:18095'}/`;
