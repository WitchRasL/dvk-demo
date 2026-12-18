// Check the files that will actually be published, including the split product details.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] || 'dist';
const read = file => readFileSync(file, 'utf8');
const readData = name => JSON.parse(read('src/data/showroom-' + name + '.json'));
const { products, sections } = readData('catalog');
const folderNames = readData('folder-names');
const news = readData('news-preview');
const headings = new Map(readData('page-index').map(({ path, title }) => [path, news[path]?.title || title]));
for (const { code, name } of sections) {
  headings.set('/catalog/' + code + '/', folderNames[code] || name);
}
const { pages } = readData('seo');
const redirects = readData('redirects');
const covers = readData('product-covers');
const details = new Map();
for (const file of readdirSync(join(dir, 'catalog-data'))) {
  const values = JSON.parse(read(join(dir, 'catalog-data', file)));
  for (const [id, record] of Object.entries(values)) {
    assert(!details.has(id), 'Duplicate item ' + id);
    details.set(id, record);
  }
}
assert.equal(details.size, products.length);
const paths = new Set(Object.keys(pages));
const normalize = value => JSON.stringify(value)?.replace(/—|(?<=\s)–(?=\s)/g, '-');
for (const product of products) {
  const id = String(product.bitrixId);
  const url = new URL(product.sourceUrl).pathname;
  assert(!paths.has(url), 'Duplicate URL ' + url);
  paths.add(url);
  const content = details.get(id);
  assert.equal(normalize(content.specs), normalize(product.specs), 'Specs ' + id);
  assert.equal(normalize(content.description), normalize(product.description), 'Text ' + id);
  const file = (covers[id]?.base || 'images/white-products/' + id) + '-1280.webp';
  const shared = process.env.V4_SHARED_DIR;
  assert(existsSync(join(dir, file)) || (shared && existsSync(join(shared, file))), 'Missing ' + file);
}
for (const key of [...paths, ...Object.keys(redirects)]) {
  const dest = redirects[key] ?? key;
  const html = read(join(dir, key, 'index.html'));
  assert(paths.has(dest), dest);
  assert(html.includes('name="robots" content="noindex, nofollow"'), 'Indexable preview ' + key);
  assert(html.includes('rel="canonical" href="https://dvk-style.ru' + dest + '"'), 'Canonical ' + key);
  assert(!/\{(NAME|MONT|CITY_P)\}/.test(html), 'Template token ' + key);
  assert(/<title>[^<]+<\/title>/.test(html) && /<meta name="description" content="[^"]+">/.test(html), 'Head ' + key);
  assert(/<h1>[^<]+<\/h1>/.test(html), 'Heading ' + key);
  if (headings.has(dest)) {
    const actual = html.match(/<h1>([^<]+)<\/h1>/)[1].replaceAll('&quot;', '"')
      .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&');
    assert.equal(normalize(actual), normalize(headings.get(dest)), 'Display heading ' + key);
  }
  if (key !== '/') assert(html.includes('#/showroom' + (dest === '/' ? '' : dest) + '"'), 'Route ' + key);
}
console.log({ pages: paths.size, products: details.size, redirects: Object.keys(redirects).length });
