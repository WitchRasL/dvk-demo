// Ядро каталога: справочники (дерево, отрасли, товары, проекты, компания) и запрос к товарам.
// Страницы и варианты читают данные только отсюда, а не из src/data/*.json.
export { LIGHT_LABELS, MATERIAL_LABELS, UNKNOWN, lightLabel, materialLabel } from './labels.js';
export { museumPageAt, museumProducts, museumRouteFor, museumSectionPath, museumSectionRoute } from './museum.js';
export {
  getCategory,
  getClientGeography,
  getCompany,
  getCycleStep,
  getDirection,
  getDirectionTotal,
  getDirections,
  getFactText,
  getIndustries,
  getIndustry,
  getProduct,
  getProductById,
  getProject,
  getProjects,
  getRepresentativeOffices,
  getSection,
  getSimilar,
} from './lookup.js';
export {
  EMPTY_QUERY,
  LIGHTS,
  PAGE_SIZE,
  SORTS,
  SORT_LABELS,
  applyFilter,
  buildCatalogUrl,
  parseCatalogParams,
  queryProducts,
  toSearchParams,
} from './query.js';
export { useCatalogQuery } from './useCatalogQuery.js';
export { normalizeSearchKey, normalizeText } from './text.js';
export { loadSiteSearch, makeSearchEntries, primarySearchEntries, searchHost, searchSite } from './site-search.js';
