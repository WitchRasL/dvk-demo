import { Link } from 'react-router';
import { useState } from 'react';
import { ArrowUpRight, CreditCard, Tag, Truck } from 'lucide-react';
import { OfferNotice } from '../../core/ui/OfferNotice.jsx';
import { isShowroomPreview } from '../../core/demo/demo.js';
import { museumSectionRoute } from '../../core/catalog/index.js';
import { catalogCrumbs, productScope } from '../../core/catalog/showroom.js';
import { similarShowroomProducts } from '../../core/catalog/showroom-matching.js';
import { getMuseumDetails } from '../../core/catalog/museum-details.js';
import productDescriptions from '../../data/showroom-product-copy.json';
import { Gallery } from '../../core/pages/parts/Gallery.jsx';
import { buildSpecRows, SpecTable } from '../../core/pages/parts/SpecTable.jsx';
import { usePageTitle } from '../../core/pages/parts/usePageTitle.js';
import { AddToKp } from '../../core/ui/AddToKp.jsx';
import { formatPrice } from '../../core/ui/format.js';
import { Crumbs, ProductCard } from './ui.jsx';
import { linkedParagraphs, ProductFooter } from './CatalogFooter.jsx';
import './museum.css';

const buyingInformation = [
  ['Акции', '/showroom/actions/', Tag],
  ['Доставка', '/showroom/services/transportnye-uslugi/dostavka-transportom-dvk-elit/', Truck],
  ['Оплата', '/showroom/services/oplata/oplata-torgovogo-oborudovaniya-metallicheskoy-mebeli-detskogo-oborudovaniya/', CreditCard],
];

const visibleSpecs = 3;
const mainSpecs = [
  /^(размеры|габариты|высота стеллажа)/i,
  /^(количество (полок|ярусов)|возрастная группа|площадь зоны безопасности)/i,
  /^(максимальная нагрузка,|нагрузка,)|нагрузка на полку/i,
  /^(материалы|конструкция$|тип хранения)/i,
];

function excerpt(text, limit) {
  if (text.length <= limit) return text;
  const start = text.slice(0, limit);
  const end = Math.max(start.lastIndexOf('\n'), start.lastIndexOf('. ') + 1);
  if (end >= limit / 2) return start.slice(0, end);
  return start.replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…';
}

function ProductSpecs({ product }) {
  const [expanded, setExpanded] = useState(false);
  const rows = buildSpecRows(product);
  if (!rows.length) return null;
  // При раскрытии первые строки остаются на месте, остальные идут в порядке каталога.
  const primary = rows.length > visibleSpecs ? mainSpecs.map(pattern => rows.find(row => pattern.test(row.label)))
    .filter(Boolean).slice(0, visibleSpecs) : [];
  const ordered = [...primary, ...rows.filter(row => !primary.includes(row))];
  const preview = ordered.slice(0, visibleSpecs).map(row => ({ ...row, value: excerpt(row.value, 160) }));
  const hasMore = rows.length > visibleSpecs || preview.some((row, i) => row.value !== ordered[i].value);
  return <section className="sr-museum__specs" aria-labelledby="museum-specs">
    <h2 id="museum-specs">Характеристики</h2>
    <div id="museum-spec-rows">
      <SpecTable product={product} rows={expanded ? ordered : preview} />
    </div>
    {hasMore && <button type="button" className="sr-museum__expand" aria-controls="museum-spec-rows"
      aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Свернуть' : 'Подробнее'}
    </button>}
  </section>;
}

export default function MuseumProduct({ product, sample = false }) {
  usePageTitle(product.name, sample ? product : undefined);
  const detail = sample ? product : getMuseumDetails(product.slug);
  const crumbs = sample ? catalogCrumbs(productScope(product)) : [{ label: 'Главная', to: '/showroom' }, { label: 'Музейные витрины', to: museumSectionRoute }];
  const [expanded, setExpanded] = useState(false);
  const description = sample ? (productDescriptions[product.bitrixId] ?? product.description) : detail?.description;
  const similar = similarShowroomProducts(product);
  const paragraphs = (description ?? '').split(/\n+/).map(line => line.trim()).filter(Boolean);
  const preview = excerpt(paragraphs.slice(0, 3).join('\n'), 240);
  return <main className="page sr-museum">
    <div className="sr-wrap">
      <Crumbs items={[...crumbs, { label: product.name }]} className="sr-museum__crumbs" />
      <article className="sr-museum__item">
        <div className="sr-museum__photo"><Gallery images={product.images} name={product.name} /></div>
        <div className="sr-museum__summary">
          <h1>{product.name}</h1>
          <div className="sr-museum__buy">
            <div className="sr-museum__order">
              <p className="sr-museum__price">{formatPrice(product)}
                {detail?.oldPrice && <del aria-label="Прежняя цена">{formatPrice({ price: detail.oldPrice })}</del>}
              </p>
              <AddToKp product={product} mode="full" className="sr-museum__kp"
                requestTo={sample || isShowroomPreview() ? '/showroom/request' : '/showroom#sr-kp-review'} />
            </div>
            {isShowroomPreview() && <nav className="sr-buy-links" aria-label="Информация для покупателя">
              {buyingInformation.map(([label, path, Icon]) => <Link key={path} to={path}>
                <Icon size={17} aria-hidden="true" />{label}<ArrowUpRight size={14} aria-hidden="true" />
              </Link>)}
            </nav>}
          </div>
          {detail?.specs.length > 0 && <ProductSpecs product={{ ...product, specs: detail.specs }} />}
        </div>
        {paragraphs.length > 0 && <section className="sr-museum__description">
          <h2>Описание</h2>
          <div id="museum-description">
            {!expanded && preview !== paragraphs.join('\n') && linkedParagraphs(preview.split('\n'), product.bitrixId)}
            <div hidden={!expanded && preview !== paragraphs.join('\n')}>{linkedParagraphs(paragraphs, product.bitrixId)}</div>
          </div>
          {preview !== paragraphs.join('\n') && <button type="button" className="sr-museum__expand" aria-controls="museum-description" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>{expanded ? 'Свернуть описание' : 'Показать полностью'}</button>}
        </section>}
      </article>
      <OfferNotice kind="catalog" />
      <section className="sr-related" aria-labelledby="related-products">
        <h2 id="related-products">Похожие товары</h2>
        {similar.length ? <ul className="sr-museum__grid">
          {similar.map(item => <li key={item.bitrixId}><ProductCard product={item} /></li>)}
        </ul> : <p>Нужна альтернатива этой модели? <Link to="/showroom#demo-request">Попросить менеджера подобрать аналог ↗</Link></p>}
      </section>
      {sample && <ProductFooter product={product} />}
    </div>
  </main>;
}
