import { useLayoutEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { clientAnchor } from './navigation.jsx';
import { getCompany, getProjects } from '../../core/catalog/index.js';
import { showroomPageAt, showroomPages, showroomPath, showroomRouteFor } from '../../core/catalog/showroom.js';
import { imageSrc, srcSet } from '../../lib/images.js';
import { asset } from '../../lib/base-url.js';
import { ImageLink } from './ImageViewer.jsx';
import { EditorialBody, EditorialImage } from './EditorialBody.jsx';
import { ProjectGallery, PublicationCards, PublicationOriginals, Team } from './PublicationCollections.jsx';
import { CallbackPhone } from './QuickRequest.jsx';
import articles from '../../data/showroom-editorial.json';
import copy from '../../data/showroom-page-text.json';
import { Directory, PageLinks } from './Directory.jsx';
import { OfferNotice } from '../../core/ui/OfferNotice.jsx';
import { YandexReviewLink } from './YandexReviewLink.jsx';

const printedDate = iso => new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));

function Certificates({ items }) {
  return <ul className="sr-directory__documents">{items.filter(i => i.image).map(item =>
    <li key={item.image.base}><ImageLink href={imageSrc(item.image.base, 1600)} back="Назад" isDocument>
      <img src={imageSrc(item.image.base, 800)} alt={item.title} width={item.image.w} height={item.image.h} loading="lazy" />
      {item.title}</ImageLink></li>)}</ul>;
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
  const reviews = page.path === '/reviews/';
  const project = page.path.startsWith('/projects/');
  const { hash } = useLocation();
  useLayoutEffect(() => {
    if (!partners || !hash.startsWith('#client-')) return;
    const card = document.getElementById(hash.slice(1));
    card?.scrollIntoView({ block: 'center', behavior: 'instant' });
    card?.focus({ preventScroll: true });
  }, [partners, hash]);
  const content = copy[page.path] ?? {};
  const article = articles[page.path];
  const cover = content.wideCover ?? article?.cover;
  const paragraphs = (content.paragraphs ?? []).filter(line => (!documents || !company.certificates.some(c => c.title === line)) && (!partners || !company.clients.some(c => c.name === line)));
  const entries = content.entries ?? [];
  const children = showroomPages.filter(p => p.parent === page.path && !p.alias && !entries.includes(p.path)).sort((a,b) => (b.date ?? '').localeCompare(a.date ?? ''));
  const relatives = (content.links ?? []).map(([title,path]) => ({ title, to: showroomRouteFor(path) })).filter(i => i.to && i.to !== showroomPath(page.path));
  const projects = project && page.path !== '/projects/' ? getProjects().filter(p => p.sourceUrl && new URL(p.sourceUrl).pathname === page.path) : [];
  const nextLink = <Link className="sr-link-arrow" to={project ? '/showroom/projects' : '/showroom#demo-request'}>{project ? 'Все проекты' : 'Обсудить с менеджером'} ↗</Link>;
  return <Directory title={page.title} subtitle={article?.subtitle} crumbs={crumbs} reading layout={article?.layout}
    dateLine={page.date && <time dateTime={page.date}>{printedDate(page.date)}</time>}
    wideCover={Boolean(content.wideCover)}
    visual={cover && <EditorialImage photo={cover} pagePath={page.path} lead />}>
    {client?.logo && <div className="sr-client-logo">
      <img className="sr-directory__logo" src={imageSrc(client.logo.base, 800)} width={client.logo.w} height={client.logo.h} alt={client.name} />
    </div>}
    {article?.body.length > 0 && <EditorialBody nodes={article.body} />}
    {content.team && <Team people={content.team} />}
    {client && !article?.body.length && !paragraphs.length &&
      <p className="sr-directory__copy">{client.name} входит в список заказчиков ДВК Стиль. <Link className="sr-link-arrow" to={showroomRouteFor(page.parent)}>Все партнёры и клиенты ↗</Link></p>}
    {paragraphs.length > 0 && <div className="sr-directory__copy">{paragraphs.map((line,i) => <p key={i}>{line}</p>)}</div>}
    {content.fields && <dl className="sr-directory__facts">{content.fields.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{label === 'E-mail' ? <a href={'mailto:' + value}>{value}</a> :
        label === 'Сайт' ? <Link to="/showroom">{value}</Link> :
        label === 'Телефон' ? company.requisites.phones.map(phone => <CallbackPhone className="sr-fact-phone" key={phone} phone={phone} officeCity="Санкт-Петербург" />) : value}</dd></div>)}</dl>}
    {reviews && <div className="sr-directory__letters">{company.letters.map(letter =>
      <figure key={letter.from + letter.date}>
        <blockquote>{letter.summary}</blockquote>
        <figcaption>{letter.from}{letter.date && ' · ' + letter.date}</figcaption>
      </figure>)}</div>}
    {content.gallery && <ProjectGallery images={content.gallery} label={page.title} />}
    {content.originals && <PublicationOriginals photos={content.originals} />}
    {content.actions && <ul className="sr-company-actions">{content.actions.map(action =>
      <li key={action.title}><Link to={action.to}>
        <span aria-hidden="true" style={{ '--service-icon': `url("${asset(action.photo[0])}")` }} />
        {action.title}
      </Link></li>)}</ul>}
    {partners && <ul className="sr-directory__clients">{company.clients.map(c => {
      const local = c.sourceUrl && new URL(c.sourceUrl).pathname;
      const identity = c.logo ? <img src={imageSrc(c.logo.base, 800)} width={c.logo.w} height={c.logo.h} alt={c.name} loading="lazy" /> : c.name;
      const summary = copy[local]?.card?.summary;
      return <li key={c.name} id={clientAnchor(c)} tabIndex={-1}>{local?.startsWith(page.path) && showroomPageAt(local)
        ? <Link className="sr-client-logo" to={showroomRouteFor(local)}>{identity}</Link> : <span className="sr-client-logo">{identity}</span>}
        {summary && <p>{summary}</p>}</li>;
    })}</ul>}
    {documents && <Certificates items={company.certificates} />}
    {projects.length > 0 && <ul className="sr-directory__projects">{projects.map(project =>
      <li key={project.slug}><Link to={'/showroom/projects/' + project.slug}>
        {project.images[0] && <img src={imageSrc(project.images[0].base, 800)} srcSet={srcSet(project.images[0].base)} sizes="(max-width: 700px) 90vw, 30vw" alt={project.images[0].alt || project.title} loading="lazy" />}
        {project.title}</Link></li>)}</ul>}
    {!partners && <PageLinks label="Страницы раздела" items={children.map(p => ({ title: p.title, to: showroomRouteFor(p.path), caption: p.date && printedDate(p.date) }))} />}
    {entries.length > 0 && <PublicationCards paths={entries} label={page.title} transport={page.path === '/services/transportnye-uslugi/'} />}
    {content.after && <EditorialBody nodes={content.after} />}
    {page.path.startsWith('/actions/') && <OfferNotice kind="promotion" />}
    {relatives.length > 0 && <PageLinks label="По теме" items={relatives.filter((r,i) => relatives.findIndex(x => x.to === r.to) === i)} />}
    {reviews ? (
      <div className="sr-review-actions">{nextLink}<YandexReviewLink write /></div>
    ) : !children.length && !entries.length && !projects.length && !relatives.length && !documents && !partners && nextLink}
  </Directory>;
}
