import { useState } from 'react';
import { museumSectionRoute } from '../../core/catalog/index.js';
import { catalogCrumbs, productScope } from '../../core/catalog/showroom.js';
import { getMuseumDetails } from '../../core/catalog/museum-details.js';
import productDescriptions from '../../data/showroom-product-copy.json';
import { Gallery } from '../../core/pages/parts/Gallery.jsx';
import { SpecTable } from '../../core/pages/parts/SpecTable.jsx';
import { usePageTitle } from '../../core/pages/parts/usePageTitle.js';
import { AddToKp } from '../../core/ui/AddToKp.jsx';
import { formatPrice } from '../../core/ui/format.js';
import { Crumbs } from './ui.jsx';
import './museum.css';

export default function MuseumProduct({ product, sample = false }) {
  usePageTitle(product.name);
  const detail = sample ? product : getMuseumDetails(product.slug);
  const crumbs = sample ? catalogCrumbs(productScope(product)) : [{ label: 'Главная', to: '/showroom' }, { label: 'Музейные витрины', to: museumSectionRoute }];
  const [expanded, setExpanded] = useState(false);
  const description = sample ? productDescriptions[product.bitrixId] : detail?.description;
  const paragraphs = (description ?? '').split(/\n+/).map(line => line.trim()).filter(Boolean);
  return <main className="page sr-museum">
    <div className="sr-wrap">
      <Crumbs items={[...crumbs, { label: product.name }]} className="sr-museum__crumbs" />
      <article>
        <div className="sr-museum__item">
          <h1>{product.name}</h1>
          <div className="sr-museum__photo"><Gallery images={product.images} name={product.name} /></div>
          <div className="sr-museum__buy">
            <p className="sr-museum__price">{formatPrice(product)}
              {detail?.oldPrice && <del aria-label="Прежняя цена">{formatPrice({ price: detail.oldPrice })}</del>}
            </p>
            <AddToKp product={product} mode="full" requestTo={sample ? '/showroom/request' : '/showroom#sr-kp-review'} />
            {detail?.specs.length > 0 && <section className="sr-museum__specs" aria-labelledby="museum-specs">
              <h2 id="museum-specs">Характеристики</h2><SpecTable product={{ ...product, specs: detail.specs }} />
            </section>}
          </div>
        </div>
        {paragraphs.length > 0 && <section className="sr-museum__description">
          <h2>Описание</h2>
          <div id="museum-description">{(expanded ? paragraphs : paragraphs.slice(0, 3)).map((line, i) => <p key={i}>{line}</p>)}</div>
          {paragraphs.length > 3 && <button type="button" aria-controls="museum-description" aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}>{expanded ? 'Свернуть описание' : 'Показать полностью'}</button>}
        </section>}
      </article>
    </div>
  </main>;
}
