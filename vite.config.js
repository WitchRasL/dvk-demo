import { sharedImages, showroomPages } from './scripts/showroom-pages.mjs';
import { splitCatalog } from './scripts/catalog-build.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { filmSources } from './src/variants/showroom/film-sources.js';

// Повторный импорт из Битрикса не должен возвращать длинные тире в тексты V3.
// Меняем пунктуацию при сборке данных, сохраняя диапазоны вроде 08:30–17:00.
function showroomCopy() {
  let enabled = false;
  return {
    name: 'showroom-copy',
    enforce: 'pre',
    configResolved(config) { enabled = config.env.VITE_DEMO === 'showroom'; },
    transform(source, id) {
      if (!enabled || !/\/src\/data\/[^/]+\.json$/.test(id)) return;
      return source.replace(/—|(?<=\s)–(?=\s)/g, '-');
    },
  };
}

function preloadShowroomPoster() {
  let enabled = false;
  return {
    name: 'preload-showroom-poster',
    configResolved(config) { enabled = config.env.VITE_DEMO === 'home'; },
    transformIndexHtml: {
      order: 'pre',
      handler() {
        if (!enabled) return;
        // The mobile viewport must be known before the preload scanner selects a poster.
        return Object.values(filmSources).map(({ poster, media }) => ({
          tag: 'link', injectTo: 'head',
          attrs: { rel: 'preload', as: 'image', fetchpriority: 'high', media, href: '/' + poster },
        }));
      },
    },
  };
}

export default defineConfig({
  base: '/dvk-demo/',
  plugins: [react(), tailwindcss(), showroomCopy(), splitCatalog(), sharedImages(), showroomPages(), preloadShowroomPoster()],
});
