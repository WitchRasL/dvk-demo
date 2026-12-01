// «Выбор направления» — bento-каталог. Три направления — три равных зала; внутри разделы — плитки разного размера.
// Фишка: когда зал вошёл в окно, над плитками по очереди зажигаются светильники (конус сверху, clip-path круга);
// курсор — луч: латунная Spotlight-рамка и тёплое пятно на фото идут за мышью (transform).
import { useRef } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { getDirectionTotal, getProduct, getProject } from '../../../core/catalog/index.js';
import { useFinePointer, usePrefersReducedMotion } from '../../../core/hooks/media.js';
import { CatalogEntryLink, useShowroomNav } from '../navigation.jsx';
import { countText, wordFor } from '../../../core/ui/format.js';
import { imageSrc, srcSet } from '../../../lib/images.js';
import { cn } from '../../../lib/utils.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { useLitOnView, usePointerLight } from '../light.js';
import { photoKind } from '../media-kind.js';
import { FROM_SITE, GENERATED_NOTES, INDUSTRY_PHOTOS, TILE_PHOTOS, heroPhoto } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { Button, SectionHeading } from '../ui.jsx';

/** Какой кадр у раздела: фото реального объекта ДВК или товар раздела (на белом — в нише, в интерьере — кадром). */
const SECTION_MEDIA = {
  'trade-equipment': { project: 'museum-bryansk', image: 1 },
  'museum-equipment': { project: 'museum-bryansk', image: 1 },
  'trade-islands': { product: 'torgovyy-modul-tmd-3210' },
  playgrounds: { project: 'playground-voronezh', image: 2 },
  benches: { product: 'skameyka-na-betonnom-osnovanii-s-222' },
  'small-architectural-forms': { product: 'urna-u-205' },
  'metal-furniture': { project: 'workshop-furniture', image: 0 },
  'metal-cabinets': { product: 'shkaf-instrumentalnyy-hard-2000-062000' },
  'metal-racks': { product: 'stellazh-metallicheskiy-ms-pro-2500-1010x800-4' },
};

/**
 * Твик «Плитки направлений»: вместо фото с сайта — сгенерированные.
 * Большая плитка ритейла берёт кадр из набора hero (его и выбирают в панели), остальные — визуализацию своего раздела.
 */
const TWEAKED_SECTION = 'trade-equipment';

function generatedFor(sectionId, tweaks) {
  if (!tweaks || tweaks.tile === FROM_SITE) return null;
  if (sectionId === 'museum-equipment') return INDUSTRY_PHOTOS.museums;
  if (sectionId === TWEAKED_SECTION) return heroPhoto(tweaks.tile);
  return TILE_PHOTOS[sectionId] ?? null;
}

function mediaFor(sectionId, tweaks) {
  const spec = SECTION_MEDIA[sectionId];
  if (!spec) return null;
  const generated = generatedFor(sectionId, tweaks);
  if (generated) return { kind: 'photo', image: generated, alt: generated.alt };
  if (spec.project) {
    const project = getProject(spec.project);
    const image = project?.images?.[spec.image] ?? project?.images?.[0];
    return image ? { kind: 'photo', image, alt: image.alt || project.title } : null;
  }
  const product = getProduct(spec.product);
  const image = product?.images?.[0];
  return image ? { kind: photoKind(product), image, alt: product.name } : null;
}

function Tile({ section, size, index }) {
  const media = mediaFor(section.id, useTweaks().values);
  return (
    <li data-section={section.id} className={cn('sr-tile', `sr-tile--${size}`)} style={{ '--i': index }}>
      <CatalogEntryLink entry={section} className="sr-tile__link">
        <span className="sr-tile__media" data-kind={media?.kind ?? 'none'}>
          {media ? (
            <img
              src={imageSrc(media.image.base)}
              srcSet={srcSet(media.image.base)}
              sizes={size === 'lg' ? '(min-width: 1024px) 30vw, 92vw' : '(min-width: 1024px) 15vw, 46vw'}
              width={media.image.w}
              height={media.image.h}
              alt=""
              loading="lazy"
              decoding="async"
            />
          ) : null}
          <span className="sr-tile__dark" />
          <span className="sr-tile__cone" />
          <span className="sr-tile__beam" data-spot="" />
        </span>
        <span className="sr-tile__text">
          <span className="sr-tile__name">{section.name}</span>
          <span className="sr-tile__count tabular">
            {countText(section.count, 'position')}
          </span>
        </span>
        <span className="sr-tile__ring" aria-hidden="true">
          <span className="sr-tile__spot" data-spot="" />
        </span>
      </CatalogEntryLink>
    </li>
  );
}

function Bay({ direction }) {
  const [ref, lit] = useLitOnView({ threshold: 0.25 });
  const total = getDirectionTotal(direction.id);
  const withMedia = direction.sections.filter((section) => SECTION_MEDIA[section.id]);
  const rest = direction.sections.filter((section) => !SECTION_MEDIA[section.id]);
  const [lead, ...small] = withMedia;
  return (
    <article id={'bay-' + direction.id} ref={ref} className="sr-bay" data-direction={direction.id} data-lit={lit || undefined}>
      <header className="sr-bay__head">
        <h3 className="sr-bay__name">
          <Link to={direction.to}>{direction.name}</Link>
        </h3>
        <p className="sr-bay__summary">{direction.summary}</p>
      </header>
      <ul className="sr-bay__tiles">
        {lead ? <Tile section={lead} size="lg" index={0} /> : null}
        {small.map((section, index) => (
          <Tile key={section.id} section={section} size="sm" index={index + 1} />
        ))}
      </ul>
      <div className="sr-bay__foot">
        {rest.length ? (
          <ul className="sr-bay__more">
            {rest.map((section) => (
              <li key={section.id}>
                <CatalogEntryLink entry={section}>
                  <span>{section.name}</span>
                  <span className="tabular">{section.count}</span>
                </CatalogEntryLink>
              </li>
            ))}
          </ul>
        ) : null}
        <Link to={direction.to} className="sr-bay__all">
          Всё направление: <span className="tabular">{total.toLocaleString('ru-RU')}</span> {wordFor(total, 'position')}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function Bento() {
  const { id } = useVariant();
  const { directions } = useShowroomNav();
  const gridRef = useRef(null);
  const fine = useFinePointer();
  const reduce = usePrefersReducedMotion();
  usePointerLight(gridRef, { enabled: fine && !reduce });
  const { tile } = useTweaks().values;
  return (
    <section className="sr-screen sr-bento" aria-labelledby="sr-bento-title">
      <div className="sr-wrap">
        <SectionHeading
          id="sr-bento-title"
          title={
            <>
              С чего начнём: <em>витрина</em>, двор или цех?
            </>
          }
          lead="Выберите своё направление — внутри разделы каталога с числом позиций на dvk-style.ru. Не уверены, куда вам, — оставьте заявку, подберём сами."
        />
        <div ref={gridRef} className="sr-bento__grid">
          {directions.map((direction) => (
            <Bay key={direction.id} direction={direction} />
          ))}
        </div>
        {tile === FROM_SITE ? null : <p className="sr-note">{GENERATED_NOTES.tiles}</p>}
        <div className="sr-bento__cta">
          <p>Не нашли свой раздел? Подберём оборудование под объект — бесплатно.</p>
          <div className="sr-bento__actions">
            <Button to={`/${id}/request`} magnetic>
              Заявка на подбор
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Button>
            <Button variant="secondary" to={`/${id}/catalog`}>
              Весь каталог
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
