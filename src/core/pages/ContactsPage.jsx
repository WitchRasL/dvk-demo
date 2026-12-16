// Контакты: обе площадки сразу, выбранный город первым; реквизиты; кнопка заявки.
import './pages.css';
import { useRef, useState } from 'react';
import { Clock, Download, ExternalLink, Mail, MapPin, Maximize2, Phone, X, ZoomIn, ZoomOut } from 'lucide-react';
import { getCompany, getRepresentativeOffices } from '../catalog/index.js';
import { isShowroomPreview } from '../demo/demo.js';
import { CITIES, useCity } from '../city/index.js';
import { Container } from '../ui/layout.jsx';
import { useVariant } from '../variants/VariantContext.jsx';
import { cn } from '../../lib/utils.js';
import { asset } from '../../lib/base-url.js';
import { RequestCta } from './parts/RequestCta.jsx';
import { usePageTitle } from './parts/usePageTitle.js';

const linkClass = 'inline-flex min-h-9 items-center gap-2 text-base text-fg underline-offset-4 hover:underline';

function Row({ icon: Icon, label, className, children }) {
  return (
    <div className={cn('grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 py-3', className)}>
      <Icon className="mt-1 size-5 text-fg-muted" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-sm text-fg-muted">{label}</dt>
        <dd className="text-base text-fg">{children}</dd>
      </div>
    </div>
  );
}

function Directions({ image: [path, width, height, alt] }) {
  const dialog = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  const src = asset(path);
  return <>
    <button className="sr-scheme-open" type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
      <img src={src} width={width} height={height} alt={alt} />
      <span><Maximize2 size={16} aria-hidden="true" /> Открыть схему целиком</span>
    </button>
    <dialog ref={dialog} className="sr-scheme-dialog" aria-label={alt} onClose={() => setZoomed(false)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
      <div className="sr-scheme-tools">
        <strong>Схема проезда в Колпино</strong>
        <button type="button" onClick={() => setZoomed(!zoomed)}>
          {zoomed ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />}
          {zoomed ? 'Уменьшить' : 'Увеличить'}
        </button>
        <a href={src} download="ДВК Стиль - схема проезда в Колпино.webp" aria-label="Скачать схему">
          <Download size={18} aria-hidden="true" /><span>Скачать</span>
        </a>
        <button type="button" aria-label="Закрыть схему" onClick={() => dialog.current.close()}><X size={21} aria-hidden="true" /></button>
      </div>
      <div className="sr-scheme-sheet" data-zoomed={zoomed || undefined} tabIndex={zoomed ? 0 : undefined}>
        <img src={src} width={width} height={height} alt={alt} />
      </div>
    </dialog>
  </>;
}

function AddressMap({ address }) {
  const [open, setOpen] = useState(false);
  const point = isShowroomPreview() && address.mapPoint;
  const coords = point && `${point.lon},${point.lat}`;
  const marker = point && `ll=${coords}&pt=${coords},pm2rdm`;
  const url = point ? `https://yandex.ru/maps/?${marker}&z=17` : address.mapUrl;
  return <>
    {url && <a href={url} target="_blank" rel="noopener noreferrer" className={cn(linkClass, 'mt-1 flex text-sm')}>
      Открыть в Яндекс Картах
      <ExternalLink className="size-3.5" aria-hidden="true" />
      <span className="sr-only">(откроется в новой вкладке)</span>
    </a>}
    {point && <details className="sr-address-map" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>{address.directions ? 'Карта и схема проезда на производство' : 'Показать на карте'}</summary>
      {open && <>
        {address.directions && <Directions image={address.directions} />}
        <iframe
          className="office-map"
          title={`Яндекс Карты · ${address.address}`}
          src={`https://yandex.ru/map-widget/v1/?${marker}&z=16&lang=ru_RU`}
          loading="lazy"
          allowFullScreen
        />
      </>}
    </details>}
  </>;
}

function AddressRows({ address, city, additional = false }) {
  const { ui } = useVariant();
  const label = address.note ? `Адрес · ${address.note.toLowerCase()}` : additional ? 'Ещё адрес' : 'Адрес';
  return <>
    <Row icon={MapPin} label={label} className={cn(address.phones?.length && 'contacts-city__location', additional && 'pt-7')}>
      <span className="contacts-city__address">{address.address}</span>
      {ui.Messengers && <ui.Messengers compact city={city} showNumber={additional} />}
      <AddressMap address={address} />
    </Row>
    {address.phones?.length > 0 && (
      <Row icon={Phone} label={<span className="sr-only">Телефоны</span>} className="contacts-city__phone-row pt-1">
        <ul className="contacts-city__phones flex flex-wrap gap-x-6" aria-label={`Телефоны · ${address.address}`}>
          {address.phones.map(phone => (
            <li key={phone}>
              <ui.PhoneLink phone={phone} {...(isShowroomPreview() ? { officeCity: city } : {})} className={cn(linkClass, 'tabular whitespace-nowrap')} />
            </li>
          ))}
        </ul>
      </Row>
    )}
  </>;
}

function CityBlock({ cityId, contacts, selected, onSelect }) {
  const { ui } = useVariant();
  const headingId = `contacts-${cityId}`;
  return (
    <section aria-labelledby={headingId} className={cn('contacts-city min-w-0 border-t pt-6', selected ? 'border-fg' : 'border-line')} data-selected={selected || undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-2xl leading-tight md:text-3xl">
          {contacts.label}
        </h2>
        {selected ? (
          <span className="rounded-base border border-line px-2.5 py-1 text-sm text-fg-muted">Ваш город в шапке</span>
        ) : onSelect ? (
          <ui.Button variant="secondary" size="sm" onClick={onSelect}>
            Показывать в шапке
            <span className="sr-only">: {contacts.label}</span>
          </ui.Button>
        ) : null}
      </div>

      <dl className="mt-3 divide-y divide-line">
        <AddressRows address={contacts} city={contacts.label} />
        {contacts.extraAddresses?.map((extra) => (
          <AddressRows key={extra.address} address={extra} city={contacts.label} additional />
        ))}
        {contacts.emails?.length ? (
          <Row icon={Mail} label="Почта">
            <ul className="flex flex-col">
              {contacts.emails.map((email) => (
                <li key={email}>
                  <a href={`mailto:${email}`} className={linkClass}>
                    {email}
                  </a>
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        {contacts.hours && <Row icon={Clock} label="Режим работы">
          <span className="tabular">{contacts.hours}</span>
          {contacts.daysOff && <span className="block text-fg-muted">{contacts.daysOff} - выходные</span>}
        </Row>}
      </dl>
    </section>
  );
}

const REQUISITE_FIELDS = [
  ['fullName', 'Полное наименование'],
  ['inn', 'ИНН'],
  ['kpp', 'КПП'],
  ['registrationNumber', 'ОГРН'],
  ['okpo', 'ОКПО'],
  ['okato', 'ОКАТО'],
  ['okopf', 'ОКОПФ'],
  ['legalAddress', 'Адрес регистрации'],
  ['postalAddress', 'Почтовый адрес'],
  ['bank', 'Банк'],
  ['account', 'Расчётный счёт'],
  ['corrAccount', 'Корреспондентский счёт'],
  ['bik', 'БИК'],
];

function Requisites({ requisites }) {
  const rows = REQUISITE_FIELDS.filter(([key]) => requisites[key]);
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid border-t border-line md:grid-cols-2 md:gap-x-12">
        {rows.map(([key, label]) => (
          <div key={key} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 border-b border-line py-3">
            <dt className="text-sm text-fg-muted">{label}</dt>
            <dd className="tabular min-w-0 text-base break-words text-fg">{key === 'legalAddress' ? requisites[key].replace(/[, ]+помещение\s+\S+$/i, '') : requisites[key]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ContactsPage() {
  const { id: variantId, ui } = useVariant();
  const { city, setCity } = useCity();
  const company = getCompany();
  usePageTitle('Контакты');

  const ordered = [city, ...CITIES.filter((id) => id !== city)].filter((id) => company.cities?.[id]);
  const representatives = isShowroomPreview() ? getRepresentativeOffices() : [];

  return (
    <main className="page page-contacts">
      <Container className="pt-8 md:pt-12">
        <ui.PageHeader
          title="Контакты"
          lead={representatives.length ? 'Адреса, телефоны и почта офисов и региональных представительств ДВК Стиль.' : 'Две площадки: Санкт-Петербург и Москва. Выбранный в шапке город - первым.'}
          breadcrumbs={[{ label: 'Главная', to: `/${variantId}` }, { label: 'Контакты' }]}
        >
          <ui.Button to={`/${variantId}/request`}>Заявка на подбор</ui.Button>
        </ui.PageHeader>
      </Container>

      <Container className="grid gap-10 py-10 md:py-14 lg:grid-cols-2 lg:gap-14">
        {ordered.map((id) => (
          <ui.Reveal key={id} className="min-w-0">
            <CityBlock cityId={id} contacts={company.cities[id]} selected={id === city} onSelect={() => setCity(id)} />
          </ui.Reveal>
        ))}
        {representatives.map(office => (
          <ui.Reveal key={office.city} className="min-w-0">
            <CityBlock cityId={office.city} contacts={office} />
          </ui.Reveal>
        ))}
      </Container>

      {company.requisites ? (
        <Container className="mt-2 md:mt-6">
          <ui.Reveal>
            <ui.SectionHeading title="Реквизиты" />
            <div className="mt-6">
              <Requisites requisites={company.requisites} />
            </div>
          </ui.Reveal>
        </Container>
      ) : null}

      {!isShowroomPreview() && <RequestCta />}
    </main>
  );
}
