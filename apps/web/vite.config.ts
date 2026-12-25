import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  // Two front pages, one build: the app, and the party games (#91).
  build: { rollupOptions: { input: ['index.html', 'games.html'] } },
});
