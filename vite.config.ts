import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/Wriiter/',
  plugins: [react(), tailwindcss()],
  resolve: {
    // A file URL's path, so no Node typings are needed just for this.
    alias: { '@': decodeURIComponent(new URL('./src', import.meta.url).pathname) },
  },
  server: { port: 5180 },
});
