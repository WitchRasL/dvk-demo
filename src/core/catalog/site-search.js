import { normalizeSearchKey, searchMatcher } from './text.js';
import { getDirections } from './lookup.js';
import { showroomSearchRows } from './showroom.js';

const indexUrl = new URL('../../data/site-search.json', import.meta.url);
const preferred = [
  ['Музейные витрины', '/catalog/vitriny-dlya-muzeya/'],
  ['Металлические верстаки', '/catalog/verstaki/'],
  ['Детские городки', '/catalog/detskie-gorodki/'],
  ['Контакты', '/company/contacts/', 'Раздел сайта'],
];
const regionalHosts = { spb: 'https://dvk-style.ru', msk: 'https://msk.dvk-style.ru' };
export const searchHost = city => regionalHosts[city] ?? regionalHosts.spb;

export function makeSearchEntries(rows) {
  return rows.map(([title, path, kind = 'Раздел каталога', terms]) => ({
    title, path, kind, key: normalizeSearchKey(terms ? title + ' ' + terms : title),
  }));
}
export const showroomSearchEntries = makeSearchEntries(showroomSearchRows);

const paths = new Set(preferred.map(([, path]) => path));
const sections = getDirections().flatMap(direction => direction.sections.flatMap(section => [section, ...section.categories]));
export const primarySearchEntries = makeSearchEntries([
  ...preferred,
  ...sections.filter(section => section.sourceUrl && !paths.has(new URL(section.sourceUrl).pathname))
    .map(section => [section.name, new URL(section.sourceUrl).pathname]),
]);
let loaded;
export function loadSiteSearch() {
  loaded ??= fetch(indexUrl).then(response => {
    if (!response.ok) throw new Error('Search index unavailable');
    return response.json();
  }).then(makeSearchEntries).catch(error => {
    loaded = undefined;
    throw error;
  });
  return loaded;
}

export function searchSite(query, entries, limit = 7) {
  const key = normalizeSearchKey(query);
  if (!key) return [];
  const tokens = key.split(' ');
  const matches = searchMatcher(query);
  const scored = [];
  for (const entry of entries) {
    if (!matches(entry.key)) continue;
    const rank = (entry.key === key ? 120 : 0) + (paths.has(entry.path) ? 48 : 0)
      + (entry.kind === 'Товар' ? 0 : 25) + (entry.key.startsWith(key) ? 22 : 0)
      + (tokens.every(token => (' ' + entry.key).includes(' ' + token)) ? 14 : 0);
    scored.push({ entry, rank });
  }
  scored.sort((a, b) => b.rank - a.rank || a.entry.title.length - b.entry.title.length || a.entry.path.length - b.entry.path.length);
  const seen = new Set();
  const results = [];
  for (const { entry } of scored) {
    if (seen.has(entry.key)) continue;
    results.push(entry);
    seen.add(entry.key);
    if (results.length === limit) break;
  }
  return results;
}
