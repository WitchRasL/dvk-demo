// «Проекты» — реальные объекты ДВК. Каждая витрина закрыта тёмными створками; когда она входит в окно,
// створки разъезжаются (transform), и за ними включается свет. Наведение — свет ярче.
import { SiteLink } from '../navigation.jsx';
import { ArrowUpRight, Camera } from 'lucide-react';
import { getDirection, getProject } from '../../../core/catalog/index.js';
import { imageSrc, srcSet } from '../../../lib/images.js';
import { cn } from '../../../lib/utils.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { useLitOnView } from '../light.js';
import { GENERATED, PROJECT_PHOTOS } from '../tweaks/photos.js';
import { useTweaks } from '../tweaks/store.jsx';
import { SectionHeading } from '../ui.jsx';

const PROJECTS = [
  { slug: 'museum-bryansk', image: 1, area: 'a', photoUrl: 'https://dvk-style.ru/upload/medialibrary/19e/19e8dbabc3782e957265526963a55fcd.jpg' },
  { slug: 'duty-free-spb', image: 1, area: 'b', photoUrl: 'https://dvk-style.ru/upload/medialibrary/686/686d6de0e0a997f7813283ec0fbad973.jpg' },
  { slug: 'pharmacy-vladivostok', image: 0, area: 'c' },
  { slug: 'playground-moscow', image: 0, area: 'd' },
  { slug: 'workshop-furniture', image: 0, area: 'e' },
];

function ProjectShowcase({ entry, generated }) {
  const { id: variantId } = useVariant();
  const [ref, lit] = useLitOnView({ threshold: 0.35 });
  const project = getProject(entry.slug);
  if (!project) return null;
  // Твик «Проекты»: визуализация вместо фото объекта; название, город и страница проекта — из данных.
  const image = (generated ? PROJECT_PHOTOS[project.slug] : null) ?? project.images?.[entry.image] ?? project.images?.[0];
  const direction = getDirection(project.direction);
  return (
    <li ref={ref} className={cn('sr-proj', `sr-proj--${entry.area}`)} data-lit={lit || undefined}>
      <SiteLink to={`/${variantId}/projects/${project.slug}`} sourceUrl={project.sourceUrl} className="sr-proj__link">
        <span className="sr-proj__media">
          {image ? (
            <img
              src={imageSrc(image.base)}
              srcSet={srcSet(image.base)}
              sizes={entry.area === 'a' ? '(min-width: 1024px) 56vw, 88vw' : '(min-width: 1024px) 40vw, 88vw'}
              width={image.w}
              height={image.h}
              alt={image.alt || project.title}
              loading="lazy"
              decoding="async"
            />
          ) : null}
          <span className="sr-proj__grade" aria-hidden="true" />
          <span className="sr-proj__door sr-proj__door--l" aria-hidden="true" />
          <span className="sr-proj__door sr-proj__door--r" aria-hidden="true" />
        </span>
        <span className="sr-proj__caption">
          <span className="sr-proj__title">{project.title}</span>
          <span className="sr-proj__meta">{[project.city, direction?.name].filter(Boolean).join(' · ')}</span>
        </span>
      </SiteLink>
      {entry.photoUrl && <a className="v2-project-photo" href={entry.photoUrl} target="_blank" rel="noreferrer"
        aria-label={`Фото объекта: ${project.title}, ${project.city}`}>
        <Camera size={16} aria-hidden="true" /> Фото объекта
      </a>}
    </li>
  );
}

export function Projects() {
  const { id } = useVariant();
  const generated = useTweaks().values.projects === GENERATED;
  return (
    <section className="sr-screen sr-projects" aria-labelledby="sr-projects-title">
      <div className="sr-wrap">
        <div className="sr-projects__head">
          <SectionHeading
            id="sr-projects-title"
            title={
              <>
                Объекты, где свет уже <em>включён</em>
              </>
            }
          />
          <SiteLink to={`/${id}/projects`} sourceUrl="https://dvk-style.ru/projects/" className="sr-link-arrow">
            Все проекты
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </SiteLink>
        </div>
        <ul className="sr-projects__grid">
          {PROJECTS.map((entry) => (
            <ProjectShowcase key={entry.slug} entry={entry} generated={generated} />
          ))}
        </ul>
      </div>
    </section>
  );
}
