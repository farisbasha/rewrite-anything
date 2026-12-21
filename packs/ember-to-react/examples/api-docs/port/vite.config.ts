import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// The original is served from the site root and links its assets with absolute addresses (`/assets/...`, `/fonts/...`).
export default defineConfig({ plugins: [react()], base: '/' });
