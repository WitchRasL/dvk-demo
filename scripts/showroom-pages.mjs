import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const readJson = name => JSON.parse(readFileSync('src/data/showroom-' + name + '.json', 'utf8'));
const escape = text => String(text ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// GitHub Pages serves all four previews in one directory. Reuse only byte-identical
// images from the pinned V3 build. Standalone builds always include every asset.
export function sharedImages() {
  const shared = process.env.V4_SHARED_DIR;
  const local = [];
  return {
    name: 'showroom-shared-images',
    apply: 'build',
    config(config) {
      if (!shared) return;
      if (!existsSync(join(shared, 'images'))) throw new Error('V3 images not found');
      const images = resolve('public/images');
      for (const entry of readdirSync(images, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const file = join(entry.parentPath, entry.name);
        const key = relative(resolve('public'), file).split(sep).join('/');
        const other = join(shared, key);
        if (key.startsWith('images/brand/') || !existsSync(other) || !readFileSync(file).equals(readFileSync(other))) local.push(key);
      }
      return {
        build: { copyPublicDir: false },
        define: {
          'import.meta.env.SHARED_IMAGE_BASE': JSON.stringify(new URL('../v3/', 'https://preview.invalid' + config.base).pathname),
          'import.meta.env.LOCAL_IMAGES': JSON.stringify(local),
        },
      };
    },
    writeBundle({ dir }) {
      if (!shared) return;
      for (const key of [...local, 'robots.txt', ...readdirSync('public/media/showroom')
        .filter(f => f.startsWith('island-loop') || !f.endsWith('.mp4')).map(f => 'media/showroom/' + f)]) {
        const dest = join(dir, key);
        mkdirSync(dirname(dest), { recursive: true });
        copyFileSync(join('public', key), dest);
      }
    },
  };
}

// A clean path on Pages has a readable HTML entry even before React starts.
// HTTP redirects, regional canonicals and indexable sitemaps belong to Bitrix.
export function showroomPages() {
  let base;
  return {
    name: 'showroom-paths',
    apply: 'build',
    configResolved(config) {
      if (config.env.VITE_DEMO === 'showroom') base = config.base;
    },
    writeBundle({ dir }) {
      if (!base) return;
      const { pages, products, formats } = readJson('seo');
      const news = readJson('news-preview');
      const aliases = readJson('redirects');
      // Match the visible V3 headings in the first HTML response, including old URLs.
      // Keep Bitrix title, description, keywords and image metadata independent.
      const catalog = readJson('catalog');
      const names = readJson('folder-names');
      const headings = new Map(readJson('page-index').map(page => [page.path, page.title]));
      for (const { code, name } of catalog.sections) {
        headings.set('/catalog/' + code + '/', names[code] || name);
      }
      for (const p of catalog.products) {
        const key = new URL(p.sourceUrl).pathname;
        if (pages[key] || !formats[products[p.bitrixId]]) throw new Error('Invalid SEO record ' + key);
        const fields = Object.entries(formats[products[p.bitrixId]]).map(([field, value]) =>
          [field, value.replaceAll('{NAME}', () => p.name)]);
        pages[key] = { ...Object.fromEntries(fields), h1: p.name };
      }
      const html = readFileSync(join(dir, 'index.html'), 'utf8');
      const seen = new Map();
      for (const key of [...Object.keys(pages), ...Object.keys(aliases)]) {
        const target = aliases[key] || key;
        if (!pages[target] || !/^\/[\wА-Яа-яЁё ./&=-]*$/.test(key) || key.includes('..')) throw new Error('Invalid path ' + key);
        const dest = join(dir, key, 'index.html');
        if (seen.get(dest) === target) continue; // trailing slash variants share one file
        if (seen.has(dest)) throw new Error('Duplicate output ' + key);
        seen.set(dest, target);
        const meta = pages[target];
        const render = value => escape(value).replaceAll('{CITY_P}', 'Санкт-Петербурге').replaceAll('{MONT}', ' и монтажом');
        const title = news[target]?.title ? news[target].title + ' | ДВК Стиль' : meta.title;
        const path = target === '/' ? '' : target;
        const address = JSON.stringify(base + '#/showroom' + path).replaceAll('<', '\\u003c');
        const header = [
          '<title>' + render(title) + '</title>',
          '<meta name="description" content="' + render(meta.description || title) + '">',
          meta.keywords && '<meta name="keywords" content="' + render(meta.keywords) + '">',
          '<link rel="canonical" href="https://dvk-style.ru' + escape(target) + '">',
        ].filter(Boolean).join('\n    ');
        const boot = key === '/' ? '' : '<script>history.replaceState(null,"",' + address + '+location.search)</script>';
        const content = '<noscript><main><h1>' + render(news[target]?.title || headings.get(target) || meta.h1 || title) + '</h1><p>' +
          render(meta.description || title) + '</p><a href="' + escape(base) + '">ДВК Стиль</a></main></noscript>';
        const result = html.replace(/<meta name="description" [^>]+>/, '').replace(/<title>.*?<\/title>/, () => header)
          .replace('<div id="root"></div>', () => boot + '<div id="root"></div>')
          .replace(/<noscript>.*?<\/noscript>/, () => content);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, result);
      }
      console.log('Showroom HTML: ' + Object.keys(pages).length + ' pages, ' + Object.keys(aliases).length + ' aliases');
    },
  };
}
