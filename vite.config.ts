import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base './' ensures the app works seamlessly on GitHub Pages (/<repo-name>/) and custom domains.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
});
