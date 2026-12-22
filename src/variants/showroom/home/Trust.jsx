import { clientLink, SiteLink } from '../navigation.jsx';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { getCompany } from '../../../core/catalog/index.js';
import { isShowroomPreview } from '../../../core/demo/demo.js';
import { prefersReducedMotion } from '../../../core/hooks/media.js';
import { imageSrc } from '../../../lib/images.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { SectionHeading } from '../ui.jsx';
import { YandexReviewLink } from '../YandexReviewLink.jsx';

const LETTERS_SHOWN = 3;

function ClientGallery({ clients }) {
  const track = useRef(null);
  const [edges, setEdges] = useState({ first: true, last: false });

  useEffect(() => {
    const list = track.current;
    function update() {
      const first = list.scrollLeft <= 2;
      const last = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
      setEdges(previous => previous.first === first && previous.last === last ? previous : { first, last });
    }
    update();
    list.addEventListener('scroll', update, { passive: true });
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    resize?.observe(list);
    return () => { resize?.disconnect(); list.removeEventListener('scroll', update); };
  }, []);

  function move(direction) {
    const list = track.current;
    list.scrollBy({ left: direction * list.clientWidth * .78, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }

  return (
    <div className="sr-client-gallery">
      <ul className="sr-trust__logos" ref={track} id="sr-client-list" aria-label="Заказчики ДВК Стиль">
        {clients.map(client => (
          <li key={client.name}>
            <SiteLink {...clientLink(client)} className="sr-trust__plaque sr-client-logo">
              <img src={imageSrc(client.logo.base)} width={client.logo.w} height={client.logo.h} alt={client.name} loading="lazy" decoding="async" />
            </SiteLink>
          </li>
        ))}
      </ul>
      <div className="sr-client-controls">
        <SiteLink sourceUrl="https://dvk-style.ru/company/partners_and_clients/" className="sr-link-arrow">Все заказчики <ArrowUpRight size={16} aria-hidden="true" /></SiteLink>
        <div role="group" aria-label="Прокрутка списка заказчиков">
          <button type="button" aria-label="Предыдущие заказчики" aria-controls="sr-client-list" disabled={edges.first} onClick={() => move(-1)}><ArrowLeft size={18} /></button>
          <button type="button" aria-label="Следующие заказчики" aria-controls="sr-client-list" disabled={edges.last} onClick={() => move(1)}><ArrowRight size={18} /></button>
        </div>
      </div>
    </div>
  );
}

export function Trust() {
  const { id } = useVariant();
  const company = getCompany();
  const clients = (company.clients ?? []).filter(client => client.logo);
  const letters = (company.letters ?? []).slice(0, LETTERS_SHOWN);
  // Госзаказ: один факт (опыт и площадки) и одна услуга — без повтора заголовка и «более 9 лет».
  const services = company.services ?? [];
  const govFact = services.find((service) => service.id === 'gov-orders');
  const tenderSpecs = services.find((service) => service.id === 'tender-specs');

  return (
    <section className="sr-screen sr-trust" aria-labelledby="sr-trust-title">
      <div className="sr-wrap">
        <SectionHeading
          id="sr-trust-title"
          title={
            <>
              Нам доверяют музеи, банки и <em>заводы</em>
            </>
          }
        />
        {clients.length > 0 && <ClientGallery clients={clients} />}
        <div className="sr-trust__columns">
          <div className="sr-trust__letters">
            <h3 className="sr-trust__subtitle">Из благодарственных писем</h3>
            <ul>
              {letters.map((letter, index) => (
                <li key={`${letter.person}-${index}`}>
                  <figure>
                    <blockquote>{letter.summary}</blockquote>
                    <figcaption>
                      <span>{letter.person ?? letter.from}</span>
                      {letter.position ? `, ${letter.position}` : ''}
                      {letter.date ? <span className="tabular"> · {letter.date}</span> : null}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
            <p className="sr-trust__note">
              <span className="sr-trust__documents">
                <SiteLink to={`/${id}/about`} sourceUrl={company.sources.reviews} className="sr-link-arrow">
                  Благодарственные письма <ArrowUpRight className="size-4" aria-hidden="true" />
                </SiteLink>
                <span aria-hidden="true">·</span>
                <SiteLink to={`/${id}/about`} sourceUrl={company.sources.licenses} className="sr-link-arrow">
                  Сертификаты <ArrowUpRight size={16} aria-hidden="true" />
                </SiteLink>
              </span>
              {isShowroomPreview() && <YandexReviewLink />}
            </p>
          </div>

          {govFact || tenderSpecs ? (
            <section aria-labelledby="sr-trust-gov">
              <SiteLink className="sr-trust__gov" aria-labelledby="sr-trust-gov sr-tender-link" sourceUrl={(tenderSpecs ?? govFact).sourceUrl}>
                <h3 id="sr-trust-gov" className="sr-trust__subtitle">
                  Госзаказ и тендеры
                </h3>
                {govFact ? <p className="sr-trust__gov-fact">{govFact.text}</p> : null}
                {tenderSpecs ? (
                  <p className="sr-trust__gov-service">
                    <span>{tenderSpecs.title}.</span> {tenderSpecs.text}
                  </p>
                ) : null}
                <span id="sr-tender-link" className="sr-link-arrow">Подготовка технического задания <ArrowUpRight size={16} aria-hidden="true" /></span>
              </SiteLink>
            </section>
          ) : null}
        </div>
      </div>
    </section>
  );
}
