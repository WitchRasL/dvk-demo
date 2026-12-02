import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { desktopFilmMedia, filmPoster, mobileFilmMedia, mobileFilmPoster } from './src/variants/showroom/film-sources.js';

function preloadShowroomPoster() {
  let enabled = false;
  return {
    name: 'preload-showroom-poster',
    configResolved(config) { enabled = config.env.VITE_DEMO === 'home'; },
    transformIndexHtml: {
      order: 'pre',
      handler() {
        if (!enabled) return;
        return [[mobileFilmPoster, mobileFilmMedia], [filmPoster, desktopFilmMedia]].map(([file, media]) => ({
          tag: 'link', injectTo: 'head-prepend',
          attrs: { rel: 'preload', as: 'image', fetchpriority: 'high', media, href: '/' + file },
        }));
      },
    },
  };
}

export default defineConfig({
  base: '/dvk-demo/',
  plugins: [react(), tailwindcss(), preloadShowroomPoster()],
});
