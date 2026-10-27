import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// API target can be overridden (e.g. VITE_API_TARGET=http://localhost:3002 npm run dev)
const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:3001';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true, // reachable from phones on the same network (http://<your-ip>:3000)
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
});
