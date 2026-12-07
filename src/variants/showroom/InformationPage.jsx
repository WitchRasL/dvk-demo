import { Link } from 'react-router';
import { getCompany, getProjects } from '../../core/catalog/index.js';
import { showroomPageAt, showroomPages, showroomPath, showroomRouteFor } from '../../core/catalog/showroom.js';
import { imageSrc, srcSet } from '../../lib/images.js';
import { asset } from '../../lib/base-url.js';
import { EditorialBody, EditorialImage } from './EditorialBody.jsx';
import articles from '../../data/showroom-editorial.json';
import copy from '../../data/showroom-page-text.json';
import { Directory, PageLinks } from './Directory.jsx';

const printedDate = iso => new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));

function Certificates({ items }) {
  return <ul className="sr-directory__documents">{items.filter(i => i.image).map(item =>
    <li key={item.image.base}><a href={imageSrc(item.image.base, 1600)} target="_blank" rel="noreferrer">
      <img src={imageSrc(item.image.base, 800)} alt={item.title} width={item.image.w} height={item.image.h} loading="lazy" />
      {item.title}</a></li>)}</ul>;
}

export default function InformationPage({ page }) {
  const crumbs = [];
  for (let parent = showroomPageAt(page.parent ?? ''); parent; parent = showroomPageAt(parent.parent ?? '')) {
    const nextTitle = crumbs[0]?.label ?? page.title;
    if (parent.title.toLocaleLowerCase('ru') !== nextTitle.toLocaleLowerCase('ru')) {
      crumbs.unshift({ label: parent.title, to: showroomRouteFor(parent.path) });
    }
  }
  const company = getCompany();
  const client = page.parent === '/company/partners_and_clients/' &&
    company.clients.find(c => c.sourceUrl && new URL(c.sourceUrl).pathname === page.path);
  const documents = page.path === '/company/licenses/';
  const partners = page.path === '/company/partners_and_clients/';
  const content = copy[page.path] ?? {};
  const article = articles[page.path];
  const paragraphs = (content.paragraphs ?? []).filter(line => (!documents || !company.certificates.some(c => c.title === line)) && (!partners || !company.clients.some(c => c.name === line)));
  const children = showroomPages.filter(p => p.parent === page.path && !p.alias).sort((a,b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const relatives = (content.links ?? []).map(([title,path]) => ({ title, to: showroomRouteFor(path) })).filter(i => i.to && i.to !== showroomPath(page.path));
  const projects = page.path.startsWith('/projects/') && page.path !== '/projects/' ? getProjects().filter(p => p.sourceUrl && new URL(p.sourceUrl).pathname === page.path) : [];
  return <Directory title={page.title} crumbs={crumbs} reading
    dateLine={page.date && <time dateTime={page.date}>{printedDate(page.date)}</time>}
    visual={article?.cover && <EditorialImage photo={article.cover} lead />}>
    {client?.logo && <img className="sr-directory__logo" src={imageSrc(client.logo.base, 800)} width={client.logo.w} height={client.logo.h} alt={client.name} />}
    {article?.body.length > 0 && <EditorialBody nodes={article.body} />}
    {paragraphs.length > 0 && <div className="sr-directory__copy">{paragraphs.map((line,i) => <p key={i}>{line}</p>)}</div>}
    {content.fields && <dl className="sr-directory__facts">{content.fields.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{label === 'Электронная почта' ? <a href={'mailto:' + value}>{value}</a> : value}</dd></div>)}</dl>}
    {page.path === '/reviews/' && <div className="sr-directory__letters">{company.letters.map(letter =>
      <figure key={letter.from + letter.date}>
        <blockquote>{letter.summary}</blockquote>
        <figcaption>{letter.from}{letter.date && ' · ' + letter.date}</figcaption>
      </figure>)}</div>}
    {content.gallery?.length > 0 && <section className="sr-project-gallery" aria-label="Дизайн магазинов">
      <p>Визуализации проектов. Нажмите на изображение, чтобы открыть оригинал.</p>
      <ul className="sr-directory__projects">{content.gallery.map(image =>
        <li key={image.file}><a href={asset(image.file)} target="_blank" rel="noreferrer">
          {image.preview ? <EditorialImage photo={image.preview} /> :
            <img src={asset(image.file)} width={image.w} height={image.h} alt="" loading="lazy" />}
          {image.caption}<span className="sr-only"> (открыть оригинал проекта)</span></a></li>)}</ul>
    </section>}
    {partners && <ul className="sr-directory__clients">{company.clients.map(c => {
      const local = c.sourceUrl && new URL(c.sourceUrl).pathname;
      const identity = c.logo ? <img src={imageSrc(c.logo.base, 800)} width={c.logo.w} height={c.logo.h} alt={c.name} loading="lazy" /> : c.name;
      return <li key={c.name}>{local?.startsWith(page.path) && showroomPageAt(local)
        ? <Link to={showroomRouteFor(local)}>{identity}</Link> : <span>{identity}</span>}</li>;
    })}</ul>}
    {documents && <Certificates items={company.certificates} />}
    {projects.length > 0 && <ul className="sr-directory__projects">{projects.map(project =>
      <li key={project.slug}><Link to={'/showroom/projects/' + project.slug}>
        {project.images[0] && <img src={imageSrc(project.images[0].base, 800)} srcSet={srcSet(project.images[0].base)} sizes="(max-width: 700px) 90vw, 30vw" alt="" loading="lazy" />}
        {project.title}</Link></li>)}</ul>}
    {!partners && <PageLinks label="Страницы раздела" items={children.map(p => ({ title: p.title, to: showroomRouteFor(p.path), caption: p.date && printedDate(p.date) }))} />}
    {relatives.length > 0 && <PageLinks label="По теме" items={relatives.filter((r,i) => relatives.findIndex(x => x.to === r.to) === i)} />}
    {!children.length && !projects.length && !relatives.length && !documents &&
      <Link className="sr-link-arrow" to={page.path.startsWith('/projects/') ? '/showroom/projects' : '/showroom#demo-request'}>{page.path.startsWith('/projects/') ? 'Все проекты' : 'Обсудить с менеджером'} ↗</Link>}
  </Directory>;
}
