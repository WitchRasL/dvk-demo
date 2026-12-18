import { useEffect, useState } from 'react';
import { ArrowDownUp, Search, Tag } from 'lucide-react';
import { Link, useNavigationType, useSearchParams } from 'react-router';
import { getIndustry, museumProducts, museumSectionRoute, normalizeSearchKey } from '../../core/catalog/index.js';
import { catalogCrumbs, catalogFolders, productsForScope, showroomPath } from '../../core/catalog/showroom.js';
import { dimensionAxes, dimensionRanges, fitsDimensions } from '../../core/catalog/showroom-matching.js';
import { searchMatcher } from '../../core/catalog/text.js';
import { usePageTitle } from '../../core/pages/parts/usePageTitle.js';
import { wordFor } from '../../core/ui/format.js';
import { imageSrc, srcSet } from '../../lib/images.js';
import { Crumbs, ProductCard } from './ui.jsx';
import { TILE_PHOTOS } from './tweaks/photos.js';
import CatalogSelect from './CatalogSelect.jsx';
import './museum.css';
import { OfferNotice } from '../../core/ui/OfferNotice.jsx';
import { pageSeo } from '../../core/catalog/showroom-seo.js';
import { CatalogFooter } from './CatalogFooter.jsx';

const sectionName = 'Музейные витрины';
const home = { label: 'Главная', to: '/showroom' };
const section = { label: sectionName, to: museumSectionRoute };
const pageSize = 20;
const priceOptions = [
  { value: '', label: 'Любая' },
  { value: 'priced', label: 'С указанной ценой' },
  { value: 'request', label: 'По запросу' },
];
const sortOptions = [
  { value: '', label: 'По каталогу' },
  { value: 'asc', label: 'Сначала дешевле' },
  { value: 'desc', label: 'Сначала дороже' },
];

export default function MuseumCatalog({ scope }) {
  const title = scope?.name ?? sectionName;
  const meta = pageSeo(scope?.path);
  const heading = meta.h1 && meta.h1.toLowerCase() !== title.toLowerCase() ? meta.h1 : title;
  const folders = catalogFolders(scope);
  usePageTitle(title);
  const [urlParams, setParams] = useSearchParams();
  const [params, setDraft] = useState(urlParams);
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType !== 'REPLACE') setDraft(urlParams);
  }, [navigationType, urlParams]);
  const query = params.get('q') ?? '';
  const price = params.get('price') ?? '';
  const order = params.get('sort') ?? '';
  const matches = searchMatcher(query);
  const industry = scope && getIndustry(params.get('industry'));
  const source = scope ? productsForScope(scope) : museumProducts;
  const { ranges, error } = dimensionRanges(params);
  const hasDimensions = !!error || ranges.length > 0;
  const results = source.filter(product => {
    if (error || !fitsDimensions(product, ranges)) return false;
    if (industry && !product.industries.includes(industry.id)) return false;
    const hasPrice = product.price != null;
    if ((price === 'priced' && !hasPrice) || (price === 'request' && hasPrice)) return false;
    return matches(normalizeSearchKey(product.name));
  });
  if (order === 'asc' || order === 'desc') {
    results.sort((a, b) => {
      if (a.price == null || b.price == null) return Number(a.price == null) - Number(b.price == null);
      return order === 'asc' ? a.price - b.price : b.price - a.price;
    });
  }
  const page = Math.max(1, Math.min(Math.ceil(results.length / pageSize), Number.parseInt(params.get('page'), 10) || 1));
  const visible = results.slice(0, pageSize * page);
  const museum = !scope || scope.code === 'vitriny-dlya-muzeya' || scope.code === 'muzeynoe-oborudovanie';
  const shelfPhoto = /^(?:seyf|kartoteki|telezhki|tumby|kassetnitsy)/.test(scope?.code) && source[0]?.images[0];
  const cover = shelfPhoto || TILE_PHOTOS[museum ? 'museum-equipment' : scope.sectionId ?? { metal: 'metal-cabinets', landscape: 'playgrounds' }[scope.direction] ?? 'trade-equipment'];
  // The hash router can commit a replace after the next keypress. Keep typing synchronous.
  function apply(next) {
    setDraft(next);
    setParams(next, { replace: true, preventScrollReset: true });
  }
  function change(key, value) {
    const next = new URLSearchParams(params);
    if (key !== 'page') next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    apply(next);
  }
  return <main className="page sr-museum sr-catalog">
    <div className="sr-wrap">
      <Crumbs items={scope ? catalogCrumbs(scope) : [home, section]} className="sr-museum__crumbs" />
      <header className="sr-museum__hero" data-product-cover={shelfPhoto ? true : undefined}>
        {cover && <img src={imageSrc(cover.base, cover.widths?.at(-1) ?? 1600)} srcSet={srcSet(cover.base, cover.widths)} sizes="(max-width: 1280px) 100vw, 1280px"
          width={cover.w} height={cover.h} alt={meta.alt || title} title={meta.imageTitle} fetchPriority="high" />}
        <h1>{!scope ? <>Музейные <em>витрины</em></> : heading}</h1>
      </header>
      {folders.length > 0 && <nav aria-label="Подразделы каталога" className="sr-catalog-children" data-catalog-direction={scope.direction}>
        {folders.map(child => <Link key={child.path} to={showroomPath(child.path)}>
          <span className="sr-catalog-children__name">{child.name}</span>
          <span aria-hidden="true">↗</span>
        </Link>)}
      </nav>}
      {industry && <p className="sr-catalog-industry">Подборка по отрасли «{industry.name}» · <Link to={showroomPath(scope.path)}>Все товары раздела</Link></p>}
      <div className="sr-museum__filters" role="search" aria-label="Поиск и фильтры по разделу">
        <label><span>Поиск по разделу</span>
          <span className="sr-museum__search"><Search size={18} aria-hidden="true" />
            <input type="search" placeholder="Название или модель" value={query} onChange={event => change('q', event.target.value)} />
          </span>
        </label>
        <CatalogSelect label="Цена" icon={Tag} options={priceOptions} value={price} onChange={value => change('price', value)} />
        <CatalogSelect label="Сортировка" icon={ArrowDownUp} options={sortOptions} value={order} onChange={value => change('sort', value)} alignEnd />
        <div className="sr-dimensions">
          {dimensionAxes.map(({ key, label }) => <fieldset key={key}>
            <legend>{label}, мм</legend>
            <div>{[['Min', 'от'], ['Max', 'до']].map(([suffix, boundary]) => {
              const param = key + suffix;
              return <label key={param}><span>{boundary}</span>
                <input type="text" inputMode="decimal" autoComplete="off" maxLength={12}
                  aria-label={label + ' ' + boundary + ', мм'} value={params.get(param) ?? ''}
                  onChange={event => change(param, event.target.value)} />
              </label>;
            })}</div>
          </fieldset>)}
        </div>
        <p className="sr-dimensions-note">Для изделий с размерами Д × Ш × В в поле «Глубина» учитывается длина.</p>
        {error && <p className="sr-dimensions-error" role="alert">{error}</p>}
      </div>
      <div className="sr-museum__result">
        <p role="status">{results.length} {wordFor(results.length, 'position')}</p>
        {(query || price || order || hasDimensions) && <button type="button" onClick={() => {
          const next = new URLSearchParams(params);
          for (const key of ['q', 'price', 'sort', 'page', ...dimensionAxes.flatMap(axis => [axis.key + 'Min', axis.key + 'Max'])]) next.delete(key);
          apply(next);
        }}>Сбросить фильтры</button>}
      </div>
      {visible.length ? <ul className="sr-museum__grid">
        {visible.map(product => <li key={product.bitrixId}><ProductCard product={product} fromCatalog /></li>)}
      </ul> : !source.length && scope ? <div className="sr-museum__empty">
        <p>Примеры товаров из этого подраздела пока не добавлены.</p>
        <Link className="sr-link-arrow" to={showroomPath(scope.parent.path)}>Перейти в раздел «{scope.parent.name}» ↗</Link>
      </div> : <p className="sr-museum__empty">Подходящих позиций не найдено. Измените запрос или сбросьте фильтры.</p>}
      {visible.length < results.length && <div className="sr-museum__more">
        <button type="button" className="sr-btn sr-btn--primary" onClick={() => change('page', String(page + 1))}>Показать ещё</button>
        <span aria-live="polite" aria-atomic="true">{visible.length} из {results.length}</span>
      </div>}
      {scope && <CatalogFooter key={scope.path} scope={scope} />}
      <OfferNotice kind="catalog" />
    </div>
  </main>;
}
