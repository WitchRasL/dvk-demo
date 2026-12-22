// «Решения по отраслям» — интерактивные табы. Выбор отрасли «включает свет» в витрине справа:
// новый кадр раскрывается кругом света от точки (clip-path), текст из полутени становится ярким.
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { buildCatalogUrl, getCategory, getSection, getIndustry, getProduct, getProject } from '../../../core/catalog/index.js';
import { useTabs } from '../../../core/hooks/useTabs.js';
import { useMediaQuery } from '../../../core/hooks/media.js';
import { isHomeOnlyDemo, isShowroomPreview } from '../../../core/demo/demo.js';
import { museumShowcases, SiteLink } from '../navigation.jsx';
import { countText } from '../../../core/ui/format.js';
import { imageSrc, srcSet } from '../../../lib/images.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { displayName, photoKind } from '../media-kind.js';
import { GENERATED, INDUSTRY_PHOTOS } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { SectionHeading } from '../ui.jsx';

/** Отрасли экрана (спецификация, «Экраны главной») и кадр для каждой: фото объекта ДВК или товар отрасли. */
const trade = getSection('retail', 'trade-equipment');
const INDUSTRIES = [
  { id: 'museums', project: 'museum-bryansk', image: 1 },
  { id: trade.id, project: 'duty-free-spb', image: 0, industry: {
    ...trade, summary: 'Витрины, прилавки и стойки для торгового зала. Выберите оборудование для выкладки, хранения и обслуживания покупателей.',
  } },
  { id: 'mall-islands', product: 'torgovyy-modul-tmd-3210' },
  // После трёх выбранных заказчиком направлений — по поисковым визитам на основной домен, сентябрь–ноябрь 2026.
  { id: 'apparel', project: 'shoes-perm', image: 0 },
  { id: 'pharmacy', project: 'pharmacy-vladivostok', image: 0 },
  { id: 'jewelry', product: 'vitrina-dlya-chasov-vchyu-23' },
  { id: 'yards-schools', product: 'igrovoy-kompleks-mgm-78-korablik' },
  { id: 'optics', product: 'vitrina-pristennaya-s-nakopitelem-vod-24' },
  { id: 'warehouses', project: 'pallet-racks', image: 0 },
].map(entry => ({ ...entry, industry: entry.industry ?? getIndustry(entry.id) }));

function frameOf(entry, tweaks) {
  const generated = tweaks?.industries === GENERATED ? INDUSTRY_PHOTOS[entry.id] : null;
  if (generated) return { kind: 'photo', image: generated };
  if (entry.project) {
    const project = getProject(entry.project);
    const image = project?.images?.[entry.image] ?? project?.images?.[0];
    return image ? { kind: 'photo', image, caption: `${project.title}${project.city ? `, ${project.city}` : ''} - объект ДВК` } : null;
  }
  const product = getProduct(entry.product);
  const image = product?.images?.[0];
  return image ? { kind: photoKind(product), image, caption: displayName(product.name) } : null;
}

/** Сколько позиций в разделах отрасли на dvk-style.ru (сумма по категориям из данных); нет категорий — 0. */
function positionsOf(industry) {
  return (industry.categoryIds ?? []).reduce((sum, id) => sum + (Number(getCategory(id)?.count) || 0), 0);
}

function IndustryLinks({ industry, variantId }) {
  if (industry.id === trade.id) return (
    <SiteLink to={`/${variantId}/catalog/retail/${trade.slug}`} sourceUrl={trade.sourceUrl} className="sr-link-arrow">
      Торговое оборудование в каталоге <ArrowUpRight size={16} aria-hidden="true" />
    </SiteLink>
  );
  if (!isHomeOnlyDemo() && !isShowroomPreview()) return <>
    <Link to={`/${variantId}/solutions/${industry.slug}`} className="sr-link-arrow">Решение: {industry.name.toLowerCase()} <ArrowUpRight size={16} /></Link>
    <Link to={buildCatalogUrl(variantId, { industry: industry.id })} className="sr-link-arrow sr-link-arrow--muted">Товары отрасли в каталоге <ArrowUpRight size={16} /></Link>
  </>;
  const links = {
    museums: [museumShowcases, getCategory('museum-equipment')],
    apparel: [getCategory('apparel-equipment'), getCategory('shoe-equipment')],
    pharmacy: [{ name: 'Оборудование для аптек', sourceUrl: industry.sourceUrl }, getCategory('pharmacy-showcases')],
  }[industry.id] ?? [{ name: 'Открыть оборудование в каталоге', sourceUrl: industry.sourceUrl }];
  return links.map(({ name, sourceUrl }, i) => <SiteLink key={sourceUrl} sourceUrl={sourceUrl} className={i ? 'sr-link-arrow sr-link-arrow--muted' : 'sr-link-arrow'}>
    {name} <ArrowUpRight size={16} aria-hidden="true" />
  </SiteLink>);
}

export function Industries({ initial = 0 }) {
  const { id: variantId } = useVariant();
  const list = INDUSTRIES;
  const desktop = useMediaQuery('(min-width: 1024px)');
  const tabs = useTabs({ count: list.length, initial, orientation: desktop ? 'vertical' : 'horizontal' });
  const tweaks = useTweaks().values;
  const current = list[tabs.selected];
  if (!current) return null;
  const { industry } = current;
  const frame = frameOf(current, tweaks);
  const positions = industry.count ?? positionsOf(industry);
  const series = industry.series?.length ?? 0;

  return (
    <section className="sr-screen sr-industries" aria-labelledby="sr-industries-title">
      <div className="sr-wrap">
        <SectionHeading
          id="sr-industries-title"
          showMark={false}
          title={
            <>
              Решения для вашего <em>объекта</em>
            </>
          }
          lead="Для музея, магазина, торгового центра или двора - выберите свой объект и посмотрите подходящее оборудование в каталоге ДВК Стиль."
        />
        <div className="sr-industries__layout">
          <div {...tabs.listProps} aria-label="Отрасли" className="sr-industries__tabs">
            {list.map((entry, index) => (
              <button key={entry.id} {...tabs.tabProps(index)} className="sr-industries__tab">
                <span className="sr-industries__tab-lamp" aria-hidden="true" />
                {entry.industry.name}
              </button>
            ))}
          </div>

          <div {...tabs.panelProps} className="sr-industries__panel">
            <figure data-industry={current.id} key={`${current.id}-${tweaks.industries}`} className="sr-industries__frame" data-kind={frame?.kind ?? 'none'}>
              {frame ? (
                <img
                  src={imageSrc(frame.image.base, 1600)}
                  srcSet={srcSet(frame.image.base)}
                  sizes="(min-width: 1024px) 46vw, 100vw"
                  width={frame.image.w}
                  height={frame.image.h}
                  alt={displayName(frame.image.alt) || frame.caption}
                  loading="lazy"
                  decoding="async"
                />
              ) : null}
              <span className="sr-industries__light" aria-hidden="true" />
              {frame?.caption && <figcaption>{frame.caption}</figcaption>}
            </figure>
            <div key={`${current.id}-text`} className="sr-industries__text">
              <div className="sr-industries__name-slot">
                <h3 className="sr-industries__name">{industry.name}</h3>
                {list.map(entry => (
                  <span key={entry.id} className="sr-industries__name" aria-hidden="true" data-size-label={entry.industry.name} />
                ))}
              </div>
              <p className="sr-industries__summary">{industry.summary}</p>
              <dl className="sr-industries__facts">
                {series ? (
                  <div>
                    <dt>Готовые серии</dt>
                    <dd className="tabular">
                      {countText(series, 'series')}
                    </dd>
                  </div>
                ) : null}
                {positions ? (
                  <div>
                    <dt>Позиций в каталоге</dt>
                    <dd className="tabular">
                      {countText(positions, 'position')}
                    </dd>
                  </div>
                ) : null}
              </dl>
              <div className="sr-industries__links">
                <IndustryLinks industry={industry} variantId={variantId} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
