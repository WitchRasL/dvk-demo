// Футер «Шоурума»: витрина гаснет последней — позиционирование, заявка, разделы, обе площадки и пометка концепта.
// Нижний отступ ≥ 72px: в левом нижнем углу плавает переключатель вариантов.
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { getCompany, getIndustry } from '../../core/catalog/index.js';
import { CITIES, useCity } from '../../core/city/index.js';
import { DEMO_REQUEST_ID, isDemoHome, isShowroomPreview } from '../../core/demo/demo.js';
import { prefersReducedMotion } from '../../core/hooks/media.js';
import { useKp } from '../../core/kp/index.js';
import { useNav } from '../../core/layout/nav.js';
import { CallbackPhone, Messengers, PRIVACY_URL } from './QuickRequest.jsx';
import { useVariant } from '../../core/variants/VariantContext.jsx';
import { ClientGeography } from './home/ClientGeography.jsx';
import { Button } from './ui.jsx';
import { CookieConsent } from './CookieConsent.jsx';
import { catalogUrl, homeSections, SectionLink, SiteLink } from './navigation.jsx';
import { OfferNotice, siteTermsPath } from '../../core/ui/OfferNotice.jsx';

const FOOTER_INDUSTRIES = ['pharmacy', 'jewelry', 'museums', 'mall-islands', 'yards-schools', 'warehouses'];

function BackToTop({ privacy }) {
  const button = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const control = button.current;
    const link = privacy.current;
    const footer = link.closest('footer');
    const updateVisibility = () => setVisible(window.scrollY > 0);
    const alignToPrivacy = () => {
      // Отступ от конца страницы до середины ссылки одинаков в любой точке прокрутки.
      const rect = link.getBoundingClientRect();
      const centerFromBottom = footer.getBoundingClientRect().bottom - rect.bottom + rect.height / 2;
      const inset = centerFromBottom - control.getBoundingClientRect().height / 2;
      control.style.setProperty('--sr-back-to-top-inset', inset + 'px');
    };
    alignToPrivacy();
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', alignToPrivacy);
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(alignToPrivacy) : null;
    for (const element of [footer, link, control]) resize?.observe(element, { box: 'border-box' });
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', alignToPrivacy);
      resize?.disconnect();
    };
  }, [privacy]);

  function backToTop() {
    document.getElementById('sr-page-start')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }

  return (
    <button ref={button} type="button" className="sr-back-to-top" data-visible={visible || undefined} disabled={!visible}
      aria-label="Наверх" onClick={backToTop}>
      <span>Наверх</span><ArrowUp size={19} aria-hidden="true" />
    </button>
  );
}

export function Footer() {
  const privacy = useRef(null);
  const { id } = useVariant();
  const { pathname } = useLocation();
  const { items, directions } = useNav();
  const { city, contacts } = useCity();
  const { count } = useKp();
  const company = getCompany();
  const phone = contacts?.phones?.[0];
  const { shortName, inn } = company.requisites;
  const industries = (items.find((item) => item.id === 'solutions')?.children ?? []).filter((item) => FOOTER_INDUSTRIES.includes(item.id));
  const pages = items.filter((item) => !item.children);
  const cities = [city, ...CITIES.filter((other) => other !== city)].filter((cityId) => company.cities?.[cityId]);

  const compact = isShowroomPreview() && pathname.replace(/\/+$/, '') === '/showroom/contacts';
  const requestButton = (
    <Button to={`/${id}/request`}>
      Заявка на подбор
      <ArrowUpRight className="size-4" aria-hidden="true" />
    </Button>
  );

  return (
    <footer className={compact ? 'sr-footer sr-footer--directory' : 'sr-footer'}>
      {!compact && <span className="sr-footer__lamp" aria-hidden="true" />}
      {isDemoHome(pathname.replace(/\/$/, '') || '/') && <ClientGeography />}
      {!compact && (
        <div className="sr-wrap sr-footer__top">
          <div className="sr-footer__brand">
            <p className="sr-footer__claim">{company.positioning}</p>
          </div>
          <div className="sr-footer__act">
            {requestButton}
            {phone ? (
              <CallbackPhone phone={phone} className="sr-footer__phone tabular">
                {phone}
                <span className="sr-only">, {contacts.label}</span>
              </CallbackPhone>
            ) : null}
            <p className="sr-footer__promise">{company.promise}</p>
          </div>
        </div>
      )}

      <div className="sr-wrap sr-footer__cols">
        <nav aria-label="Каталог в подвале" className="sr-footer__col">
          <h2 className="sr-footer__title">Каталог</h2>
          <ul>
            {directions.map((direction) => (
              <li key={direction.id}>
                <SectionLink to={direction.to} targetId={'bay-' + direction.id}>{direction.name}</SectionLink>
              </li>
            ))}
            <li>
              <SiteLink to={`/${id}/catalog`} sourceUrl={catalogUrl}>Весь каталог</SiteLink>
            </li>
          </ul>
        </nav>
        <nav aria-label="Решения в подвале" className="sr-footer__col">
          <h2 className="sr-footer__title">Решения</h2>
          <ul>
            {industries.map((industry) => (
              <li key={industry.id}>
                <SiteLink to={industry.to} sourceUrl={getIndustry(industry.id)?.sourceUrl}>{industry.label}</SiteLink>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Компания в подвале" className="sr-footer__col">
          <h2 className="sr-footer__title">Компания</h2>
          <ul>
            {pages.map((item) => (
              <li key={item.id}>
                <SectionLink to={item.to} targetId={homeSections[item.id]}>{item.label}</SectionLink>
              </li>
            ))}
            {(!compact || count > 0) && <li>
              <SectionLink to={`/${id}/request`} targetId={count ? 'sr-kp-review' : DEMO_REQUEST_ID}>{count ? 'Корзина запроса' : 'Быстрая заявка'}</SectionLink>
            </li>}
          </ul>
        </nav>
        {compact ? (
          <div className="sr-footer__help">
            <h2>Нужна помощь с выбором?</h2>
            {requestButton}
          </div>
        ) : (
          <div className="sr-footer__col sr-footer__col--contacts">
            <h2 className="sr-footer__title">Площадки</h2>
            <ul className="sr-footer__cities">
              {cities.map((cityId) => {
                const place = company.cities[cityId];
                return (
                  <li key={cityId}>
                    <h3 className="sr-footer__city">{place.label}</h3>
                    <p className="sr-footer__address">{place.address}</p>
                    <Messengers compact city={place.label} />
                    {place.phones?.[0] ? (
                      <CallbackPhone phone={place.phones[0]} className="tabular">
                        <span className="sr-only">{place.label}: </span>
                        {place.phones[0]}
                      </CallbackPhone>
                    ) : null}
                    {place.emails?.[0] ? (
                      <a href={`mailto:${place.emails[0]}`}>
                        <span className="sr-only">{place.label}: </span>
                        {place.emails[0]}
                      </a>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="sr-wrap sr-footer__base">
        {isShowroomPreview() && (
          <p className="sr-footer__owner">
            Сайт «ДВК СТИЛЬ» является официальным сайтом{' '}
            {shortName.toUpperCase().replace(/^ООО (.+)$/, 'ООО «$1»')} (ИНН&nbsp;{inn}).
          </p>
        )}
        <OfferNotice kind="footer" />
        {isShowroomPreview() && <SiteLink to="/showroom/site-map">Все разделы сайта</SiteLink>}
        {isShowroomPreview() && <SiteLink to={'/showroom' + siteTermsPath}>Информация о сайте</SiteLink>}
        <a ref={privacy} href={PRIVACY_URL} target="_blank" rel="noreferrer">Политика обработки персональных данных</a>
        {isShowroomPreview() && <CookieConsent />}
        {isShowroomPreview() && <small className="sr-footer__copyright">ДВК Стиль © 1998 - {new Date().getFullYear()}</small>}
        <BackToTop privacy={privacy} />
        {import.meta.env.BASE_URL.endsWith('/v2/') && <a href="../">Сравнить с V1 ↗</a>}
      </div>
    </footer>
  );
}
