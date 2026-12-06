import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { priceHistoryPlugin } from './vite-price-history-plugin.js';
import { portalFeedPlugin } from './vite-portal-feed-plugin.js';
import { gamePassStatusPlugin } from './vite-gamepass-status-plugin.js';
import { ogPlugin } from './vite-og-plugin.js';

export default defineConfig({
  plugins: [tailwindcss(), react(), priceHistoryPlugin(), portalFeedPlugin(), gamePassStatusPlugin(), ogPlugin()],
  define: {
    __APP_UPDATED_AT__: JSON.stringify(new Date().toISOString()),
  },
  server: {
    port: 5173,
    open: true,
  },
});

