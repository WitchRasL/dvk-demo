import { Link } from 'react-router';
import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import { showroomPageAt, showroomRouteFor } from '../../core/catalog/showroom.js';
import { asset } from '../../lib/base-url.js';
import { ImageLink } from './ImageViewer.jsx';
import { CallbackPhone } from './QuickRequest.jsx';
import { EditorialBody, EditorialImage } from './EditorialBody.jsx';
import articles from '../../data/showroom-editorial.json';
import copy from '../../data/showroom-page-text.json';

export function Team({ people }) {
  return <ul className="sr-team" aria-label="Сотрудники компании">{people.map(person =>
    <li key={person.name}>
      <EditorialImage photo={person.photo} />
      <div>
        <h2>{person.name}</h2>
        <p>{person.role}</p>
        <CallbackPhone phone={person.phone} officeCity="Санкт-Петербург"><Phone aria-hidden="true" size={15} />{person.phone}</CallbackPhone>
        <a href={'mailto:' + person.email}><Mail aria-hidden="true" size={15} />{person.email}</a>
      </div>
    </li>)}</ul>;
}

export function PublicationCards({ paths, label, albums = false, transport = false }) {
  return <ul className="sr-publications" aria-label={label} data-transport={transport || undefined}>{paths.map(path => {
    const page = showroomPageAt(path);
    const card = copy[path]?.card;
    const transportPhoto = transport ? card?.photo ?? copy[path]?.wideCover : null;
    const photo = transportPhoto ?? articles[path]?.cover ?? card?.photo;
    return <li key={path}><Link to={showroomRouteFor(path)}>
      {photo && <div className="sr-publication-photo"><EditorialImage photo={photo} pagePath={path} /></div>}
      <div className="sr-publication-caption">
        {page.date && <time dateTime={page.date}>{new Date(page.date + 'T12:00:00Z').toLocaleDateString('ru-RU', { timeZone: 'UTC' })}</time>}
        <h3>{page.title}<ArrowUpRight size={16} aria-hidden="true" /></h3>
        {albums ? <p>Фотографий в альбоме - {copy[path].gallery.length}</p> : card?.summary && <p>{card.summary}</p>}
      </div>
    </Link>
      {albums && card?.summary && <details className="sr-album-description">
        <summary>Описание альбома</summary><p>{card.summary}</p>
      </details>}
    </li>;
  })}</ul>;
}

export function ProjectGallery({ images, label }) {
  return <section className="sr-project-gallery" aria-label={label}>
    <ul className="sr-directory__projects">{images.map(image =>
      <li key={image.file}><ImageLink href={asset(image.file)} label={label} back="Назад к альбому">
        {image.preview ? <EditorialImage photo={image.preview} /> :
          <img src={asset(image.file)} width={image.w} height={image.h} alt={image.caption || label} loading="lazy" />}
        <span>{image.caption}</span><span className="sr-only"> (увеличить фотографию)</span>
      </ImageLink></li>)}</ul>
  </section>;
}

export function PublicationOriginals({ photos }) {
  return <details className="sr-publication-originals">
    <summary>Изображения из публикации <span>({photos.length})</span></summary>
    <ul>{photos.map(photo =>
      <li key={photo[0]}><ImageLink href={asset(photo[0])} back="К публикации">
        <EditorialImage photo={photo} />
        <span className="sr-only">Открыть изображение полностью</span>
      </ImageLink></li>)}</ul>
  </details>;
}

export function ProjectCollections({ gallery = false }) {
  const record = copy['/projects/'];
  if (gallery) return <details className="sr-publication-originals">
    <summary>Минута хорошего настроения</summary>
    <ProjectGallery images={record.gallery} label="Минута хорошего настроения" />
  </details>;
  return <section className="sr-project-albums" aria-label="Виды проектов">
    {articles['/projects/']?.body && <EditorialBody nodes={articles['/projects/'].body} />}
    <PublicationCards paths={record.entries} label="Виды проектов" albums />
  </section>;
}
