import { useId, useRef, useState } from 'react';
import { ChevronDown, Clock, Copy, Download, ExternalLink, MapPin, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { getCompany } from '../../core/catalog/index.js';
import { formatPhone } from '../../core/request/index.js';
import { asset } from '../../lib/base-url.js';
import { CallbackPhone, Messengers } from './QuickRequest.jsx';
import { Crumbs } from './ui.jsx';
import './contacts.css';

function Directions({ image: [path, width, height, alt] }) {
  const dialog = useRef(null);
  const [zoomed, setZoomed] = useState(false);
  const src = asset(path);
  return <>
    <button className="sr-scheme-open" type="button" aria-haspopup="dialog" onClick={() => {
      if (typeof dialog.current?.showModal === 'function') dialog.current.showModal();
      else window.open(src, '_blank', 'noopener,noreferrer');
    }}>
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
  const panel = useId();
  const point = address.mapPoint;
  if (!point) return null;
  const coords = `${point.lon},${point.lat}`;
  const marker = `ll=${coords}&pt=${coords},pm2rdm`;
  const showLabel = address.directions ? 'Карта и схема' : 'Показать на карте';
  return <>
    <button className="sr-contacts__map-button" type="button" aria-expanded={open} aria-controls={panel}
      onClick={() => setOpen(!open)}>
      {open ? <X size={19} aria-hidden="true" /> : <MapPin size={19} aria-hidden="true" />}
      {open ? 'Скрыть карту' : showLabel}
      <span className="sr-only"> · {address.address}</span>
    </button>
    <div id={panel} className="sr-address-map" hidden={!open}>
      {open && <>
        <a href={`https://yandex.ru/maps/?${marker}&z=17`} target="_blank" rel="noopener noreferrer">
          Открыть в Яндекс Картах
          <ExternalLink size={16} aria-hidden="true" />
          <span className="sr-only">(откроется в новой вкладке)</span>
        </a>
        <div className="sr-contacts__maps">
          {address.directions && <Directions image={address.directions} />}
          <iframe
            className="office-map"
            title={`Яндекс Карты · ${address.address}`}
            src={`https://yandex.ru/map-widget/v1/?${marker}&z=16&lang=ru_RU`}
            loading="lazy"
            allowFullScreen
          />
        </div>
      </>}
    </div>
  </>;
}

function Location({ address, city }) {
  // Название города уже стоит в заголовке. Для карт и звонков сохраняем полный адрес.
  const local = address.address.replace(city + ', ', '');
  const mall = local.match(/ТЦ «[^»]+»/)?.[0];
  const title = address.directions ? 'Производство в Колпино' : mall;
  const street = local.replace(/^Колпино, /, '').replace(/ТЦ «[^»]+», /, '');
  return (
    <div className="sr-contacts__location">
      <div>
        {title && <h3>{title}</h3>}
        <p>{street.charAt(0).toUpperCase() + street.slice(1).replace('м. «', 'м. «')}</p>
        <ul className="sr-contacts__phones" aria-label={`Телефоны · ${address.address}`}>
          {address.phones.map(phone => (
            <li key={phone}><CallbackPhone phone={phone} officeCity={city} /></li>
          ))}
        </ul>
      </div>
      <AddressMap address={address} />
    </div>
  );
}

function Office({ office }) {
  const heading = 'contacts-' + office.id;
  // График представительств совпадает с петербургским только в этой таблице.
  const schedule = ['Краснодар', 'Южно-Сахалинск'].includes(office.city) ? getCompany().cities.spb : office;
  return (
    <section className="sr-contacts__city" aria-labelledby={heading}>
      <div>
        <h2 id={heading} tabIndex={-1}>{office.label}</h2>
        {schedule.hours && <div className="sr-contacts__hours">
          <Clock size={17} aria-hidden="true" />
          <div>
            <span>{schedule.hours}</span>
            {schedule.daysOff && <span>{schedule.daysOff} - выходные</span>}
          </div>
        </div>}
        {office.emails.map(email => <a className="sr-contacts__mail" href={`mailto:${email}`} key={email}>{email}</a>)}
      </div>
      <div>
        <Location address={office} city={office.label} />
        {office.extraAddresses?.map(address => <Location key={address.address} address={address} city={office.label} />)}
      </div>
    </section>
  );
}

function CompanyDetails({ rows, children }) {
  const { shortName, inn } = getCompany().requisites;
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(rows.map(({ label, value }) => label + ': ' + value).join('\n'));
      setMessage('Реквизиты скопированы');
    } catch {
      setMessage('Не удалось скопировать. Выделите данные в таблице и скопируйте вручную.');
    }
  }
  return (
    <details className="sr-contacts__details" onToggle={() => setMessage('')}>
      <summary>
        <span className="sr-contacts__label">Реквизиты</span>
        <span className="sr-contacts__identity">{shortName.replace(/^ООО (.+)$/, 'ООО «$1»')} <span>ИНН {inn}</span></span>
        <span className="sr-contacts__expand">Все реквизиты <ChevronDown size={18} aria-hidden="true" /></span>
      </summary>
      <div className="sr-contacts__records">
        {children}
        <div className="sr-contacts__copy">
          <button type="button" onClick={copy}><Copy size={17} aria-hidden="true" /> Скопировать реквизиты</button>
          <span role="status">{message}</span>
        </div>
      </div>
    </details>
  );
}

function jumpToCity(id) {
  const title = document.getElementById('contacts-' + id);
  title.focus({ preventScroll: true });
  title.scrollIntoView({ block: 'start' });
}

export default function ContactDirectory({ offices, rows, children }) {
  return (
    <main className="page page-contacts sr-contacts">
      <header className="sr-contacts__header">
        <div>
          <Crumbs items={[{ label: 'Главная', to: '/showroom' }, { label: 'Контакты' }]} />
          <h1>Контакты</h1>
          <nav aria-label="Перейти к городу" className="sr-contacts__jump">
            {offices.map(({ id, label }) => <button key={id} type="button" onClick={() => jumpToCity(id)}>{label}</button>)}
          </nav>
        </div>
        <div className="sr-contacts__write">
          <div><span>Написать нам</span><CallbackPhone phone={formatPhone(getCompany().messengers.phone)} /></div>
          <Messengers showNumber={false} />
        </div>
      </header>
      <div className="sr-contacts__cities">
        {offices.map(office => <Office key={office.id} office={office} />)}
      </div>
      {rows.length > 0 && <CompanyDetails rows={rows}>{children}</CompanyDetails>}
    </main>
  );
}
