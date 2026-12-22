// Шапка «Шоурума»: знак и меню, мега-меню каталога по трём равным направлениям, решения по отраслям,
// город, телефон, счётчик запроса КП и золотая заявка. На главной лежит поверх hero и проявляется, когда hero ушёл.
import { onPageScroll, pageTop } from '../../core/layout/page-scroll.js';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowUpRight, ChevronDown, ShoppingCart, Phone } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { useCity } from '../../core/city/index.js';
import { getCompany, getIndustry } from '../../core/catalog/index.js';
import { DEMO_REQUEST_ID, isShowroomPreview } from '../../core/demo/demo.js';
import { useMediaQuery } from '../../core/hooks/media.js';
import { useFocusTrap } from '../../core/hooks/useFocusTrap.js';
import { useHeaderMenu } from '../../core/hooks/useHeaderMenu.js';
import { useKp } from '../../core/kp/index.js';
import { catalogUrl, CatalogEntryLink, homeSections, SectionLink, SiteLink, useShowroomNav } from './navigation.jsx';
import { HeaderSearch } from './HeaderSearch.jsx';
import { CallbackPhone } from './QuickRequest.jsx';
import { CitySwitch as CoreCitySwitch } from '../../core/ui/CitySwitch.jsx';
import { wordFor } from '../../core/ui/format.js';
import { useVariant } from '../../core/variants/VariantContext.jsx';
import { Button } from './ui.jsx';

const HOVER_OPEN_MS = 90;
const HOVER_CLOSE_MS = 220;

/** Знак ДВК: две латунные наклонные планки (развитие знака из референса) и словесный знак. */
export function Logo({ to, className, onClick, id }) {
  const gradient = useId();
  return (
    <Link id={id} to={to} onClick={onClick} className={cn('sr-logo', className)} aria-label="ДВК Стиль - на главную">
      <svg className="sr-logo__mark" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#ffe6aa" />
            <stop offset=".55" stopColor="#e9bb6a" />
            <stop offset="1" stopColor="#b97e32" />
          </linearGradient>
        </defs>
        <path d="M11.5 28 22 2h4.5L16 28z" fill={`url(#${gradient})`} />
        <path d="M3.5 28 9 14.5h3.4L6.9 28z" fill={`url(#${gradient})`} />
      </svg>
      <span className="sr-logo__word">ДВК Стиль</span>
    </Link>
  );
}

/** Город в шапке: две кнопки, выбранная подсвечена. Меняет телефон, почту и адрес по всему сайту. */
export function CitySwitch({ className }) {
  return <CoreCitySwitch className={cn('sr-city', className)} buttonClassName="sr-city__btn" label="Выбор города" />;
}

function KpLink({ to, className, onClick }) {
  const { count } = useKp();
  return (
    <SectionLink to={to} targetId={count || isShowroomPreview() ? 'sr-kp-review' : DEMO_REQUEST_ID} onClick={onClick} className={cn('sr-kp', className)} data-filled={count > 0 || undefined}>
      <ShoppingCart className="size-[1.15rem]" aria-hidden="true" />
      <span className="sr-only">Корзина запроса,</span>
      <span className="sr-kp__count tabular">
        {count}
        <span className="sr-only"> {wordFor(count, 'position')}</span>
      </span>
    </SectionLink>
  );
}

function PhoneLink({ className }) {
  const { contacts } = useCity();
  const phone = contacts?.phones?.[0];
  if (!phone) return null;
  return (
    <CallbackPhone phone={phone} className={cn('sr-phone tabular', className)}>
      <Phone className="size-4" aria-hidden="true" />
      <span className="sr-phone__number">{phone}</span>
      <span className="sr-only">, {contacts.label}</span>
    </CallbackPhone>
  );
}

/** Мега-меню каталога: три направления равного веса, у каждого разделы с числом позиций на dvk-style.ru. */
function CatalogPanel({ id, variantId, directions, onNavigate, onPointerEnter }) {
  return (
    <section id={id} aria-label="Каталог по направлениям" className="sr-mega" onPointerEnter={onPointerEnter}>
      <div className="sr-mega__inner">
        <ul className="sr-mega__grid">
          {directions.map((direction) => (
            <li key={direction.id} className="sr-mega__col" data-direction={direction.id}>
              <span className="sr-mega__lamp" aria-hidden="true" />
              <SectionLink to={direction.to} targetId={'bay-' + direction.id} className="sr-mega__dir" onClick={onNavigate}>
                {direction.name}
              </SectionLink>
              {direction.summary ? <p className="sr-mega__summary">{direction.summary}</p> : null}
              <ul className="sr-mega__sections">
                {direction.sections.map((section) => (
                  <li key={section.id}>
                    <CatalogEntryLink entry={section} onClick={onNavigate} className="sr-mega__section">
                      <span>{section.name}</span>
                      <span className="tabular sr-mega__count" title="Позиций в каталоге">
                        {section.count}
                      </span>
                    </CatalogEntryLink>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <div className="sr-mega__foot">
          <SiteLink to={`/${variantId}/catalog`} sourceUrl={catalogUrl} onClick={onNavigate} className="sr-mega__all">
            Весь каталог
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </SiteLink>
          <SectionLink to={isShowroomPreview() ? '/showroom#' + homeSections.solutions : `/${variantId}/solutions/museums`} targetId={homeSections.solutions} onClick={onNavigate} className="sr-mega__all">Решения по отраслям <ArrowUpRight size={16} /></SectionLink>
        </div>
      </div>
    </section>
  );
}

const buyerGroups = [
  { title: 'Услуги', links: [
    ['Замер и планировка', '/services/zamer/zamer-i-planirovka/'],
    ['Дизайн-проект', '/services/dizayn-proekt/dizayn-magazina/'],
    ['Доставка и самовывоз', '/services/transportnye-uslugi/'],
    ['Монтаж и такелаж', '/services/montazh-takelazh/montazh/'],
    ['Оплата', '/services/oplata/oplata-torgovogo-oborudovaniya-metallicheskoy-mebeli-detskogo-oborudovaniya/'],
    ['Госзаказ и тендеры', '/services/goszakazy-tendery/podgotovka-tekhzadaniya/'],
  ] },
  { title: 'О компании', links: [
    ['О ДВК Стиль', '/company/'],
    ['Наше производство', '/company/nashe-proizvodstvo/'],
    ['Заказчики', '/company/partners_and_clients/'],
    ['Отзывы и письма', '/reviews/'],
    ['Сертификаты', '/company/licenses/'],
    ['Реквизиты', '/company/requisites/'],
  ] },
  { title: 'Полезное', links: [
    ['Акции', '/actions/'],
    ['Частые вопросы', '#sr-faq-title'],
    ['Статьи', '/articles/'],
    ['Новости', '/news/'],
  ] },
];

function BuyerLinks({ onNavigate }) {
  return <div className="sr-buyers">
    {buyerGroups.map(({ title, links }) => (
      <div key={title}>
        <h3>{title}</h3>
        <ul>{links.map(([label, path]) => (
          <li key={path}>{path.startsWith('#')
            ? <SectionLink to={'/showroom' + path} targetId={path.slice(1)} onClick={onNavigate}>{label}</SectionLink>
            : <SiteLink sourceUrl={new URL(path, catalogUrl).href} onClick={onNavigate}>{label}</SiteLink>}
          </li>
        ))}</ul>
      </div>
    ))}
  </div>;
}

function MobileMenu({ id, variantId, items, directions, onClose }) {
  const company = getCompany();
  const solutions = items.find((item) => item.id === 'solutions');
  const plain = items.filter((item) => !item.children);
  return (
    <div id={id} className="sr-drawer">
      <nav aria-label="Меню сайта" className="sr-drawer__nav">
        <p className="sr-drawer__group">Каталог</p>
        <ul className="sr-drawer__dirs">
          {directions.map((direction) => (
            <li key={direction.id} data-direction={direction.id}>
              <details>
                <summary>
                  {direction.name}
                  <ChevronDown className="size-4" aria-hidden="true" />
                </summary>
                <ul>
                  <li>
                    <SectionLink to={direction.to} targetId={'bay-' + direction.id} onClick={onClose}>
                      Всё направление
                    </SectionLink>
                  </li>
                  {direction.sections.map((section) => (
                    <li key={section.id}>
                      <CatalogEntryLink entry={section} onClick={onClose}>
                        {section.name}
                        <span className="tabular">{section.count}</span>
                      </CatalogEntryLink>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
        {solutions ? (
          <details className="sr-drawer__solutions">
            <summary>
              Решения по отраслям
              <ChevronDown className="size-4" aria-hidden="true" />
            </summary>
            <ul>
              {solutions.children.map((industry) => (
                <li key={industry.id}>
                  <SiteLink to={industry.to} sourceUrl={getIndustry(industry.id)?.sourceUrl} onClick={onClose}>
                    {industry.label}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
        <details className="sr-drawer__solutions">
          <summary>Покупателям <ChevronDown className="size-4" aria-hidden="true" /></summary>
          <BuyerLinks onNavigate={onClose} />
        </details>
        <ul className="sr-drawer__links">
          {plain.map((item) => (
            <li key={item.id}>
              <SectionLink to={item.to} targetId={homeSections[item.id]} onClick={onClose}>
                {item.label}
              </SectionLink>
            </li>
          ))}
          <li>
            <KpLink to={`/${variantId}/request`} onClick={onClose} className="sr-kp--drawer" />
          </li>
        </ul>
      </nav>
      <div className="sr-drawer__foot">
        <CitySwitch />
        <PhoneLink className="sr-phone--large" />
        <SectionLink to={`/${variantId}/request`} targetId={DEMO_REQUEST_ID} onClick={onClose} className="sr-btn sr-btn--primary sr-btn--md sr-drawer__cta">
          Заявка на подбор
        </SectionLink>
        <p className="sr-drawer__promise">{company.promise}</p>
      </div>
    </div>
  );
}

/** Шапка прозрачна, пока под ней hero главной; дальше — сплошная. */
function useOverHero(active) {
  const [over, setOver] = useState(active);
  useEffect(() => {
    if (!active) {
      setOver(false);
      return undefined;
    }
    let frame = 0;
    const check = () => {
      frame = 0;
      const hero = document.querySelector('.sr-hero');
      setOver(Boolean(hero) && pageTop() < 8);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    const stopScroll = onPageScroll(schedule);
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      stopScroll();
      window.removeEventListener('resize', schedule);
    };
  }, [active]);
  return over;
}

export function Header() {
  const { id: variantId } = useVariant();
  const { items, directions } = useShowroomNav();
  const { pathname } = useLocation();
  const headerRef = useRef(null);
  const timer = useRef(null);
  // Общее состояние меню шапки (ядро): 'catalog' | 'solutions' | 'mobile' | null; Esc, клик мимо и смена страницы закрывают.
  const { open, show, toggle: toggleMenu, close: closeMenu, panelId, triggerProps } = useHeaderMenu({ containerRef: headerRef, keepOnOutsidePress: ['mobile'] });
  const mobileOpen = open === 'mobile';
  const desktopNav = useMediaQuery('(min-width: 1200px)');
  useFocusTrap(headerRef, { active: mobileOpen, initialFocus: false });
  useLayoutEffect(() => {
    if (!mobileOpen) return;
    if (desktopNav) {
      closeMenu();
      return;
    }
    const background = (headerRef.current.closest('.variant-root') ?? headerRef.current.parentElement).querySelectorAll(':is(main, footer, .sr-cookie-notice):not([inert])');
    background.forEach(element => element.setAttribute('inert', ''));
    return () => background.forEach(element => element.removeAttribute('inert'));
  }, [mobileOpen, desktopNav, closeMenu]);
  const menu = open === 'mobile' ? null : open; // выпадающее мега-меню
  const isHome = pathname === `/${variantId}` || pathname === `/${variantId}/`;
  const overHero = useOverHero(isHome);
  const pageRoot = pathname.split('/')[2] ?? '';

  useEffect(() => () => clearTimeout(timer.current), []);

  const openedBy = useRef(null);
  const hoverOpen = (next) => (event) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      openedBy.current = 'hover';
      show(next);
    }, HOVER_OPEN_MS);
  };
  const hoverClose = (event) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(timer.current);
    timer.current = setTimeout(closeMenu, HOVER_CLOSE_MS);
  };
  const hoverKeep = () => clearTimeout(timer.current);
  // Клик по уже открытому наведением меню его не закрывает: мышь сначала наводит, потом кликает.
  const toggle = (next) => () => {
    clearTimeout(timer.current);
    if (menu === next && openedBy.current === 'hover') {
      openedBy.current = 'click';
      return;
    }
    openedBy.current = 'click';
    toggleMenu(next);
  };
  const toggleDrawer = event => {
    clearTimeout(timer.current); // отложенное закрытие мега-меню не должно закрыть меню телефона
    if (!mobileOpen) {
      const gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      headerRef.current.style.setProperty('--v2-menu-gutter', gap + 'px');
    }
    event.currentTarget.focus({ preventScroll: true });
    toggleMenu('mobile');
  };
  return (
    <div
      ref={headerRef}
      className="sr-header"
      data-over-hero={overHero || undefined}
      data-menu={open || undefined}
      role={mobileOpen ? 'dialog' : 'banner'}
      aria-modal={mobileOpen || undefined}
      aria-label={mobileOpen ? 'Меню' : undefined}
      onPointerLeave={menu ? hoverClose : undefined}
      onPointerEnter={hoverKeep}
    >
      <div className="sr-header__bar">
        <Logo id="sr-page-start" to={`/${variantId}`} className="sr-header__logo" onClick={mobileOpen ? closeMenu : undefined} />

        <nav aria-label="Основная навигация" className="sr-header__nav">
          <ul>
            {items.filter((item) => item.id !== 'solutions').map((item) => {
              const root = item.to.split('/')[2];
              const active = pageRoot === root || (item.id === 'catalog' && pageRoot === 'product');
              if (item.id === 'catalog') {
                const key = item.id;
                return (
                  <li key={item.id} onPointerEnter={hoverOpen(key)}>
                    <button
                      type="button"
                      className="sr-btn sr-btn--primary sr-btn--sm sr-nav__catalog"
                      data-active={active || undefined}
                      {...triggerProps(key)}
                      onClick={toggle(key)}
                    >
                      {item.label}
                      <ChevronDown className="sr-nav__chevron size-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              }
              return (
                <li key={item.id} data-nav={item.id} onPointerEnter={menu ? hoverClose : undefined}>
                  <SectionLink to={item.to} targetId={homeSections[item.id]} className="sr-nav__item" data-active={active || undefined} aria-current={active ? 'page' : undefined}>
                    {item.label}
                  </SectionLink>
                </li>
              );
            })}
            <li onPointerEnter={hoverOpen('buyers')}>
              <button type="button" className="sr-nav__item" {...triggerProps('buyers')} onClick={toggle('buyers')}>
                Покупателям <ChevronDown className="sr-nav__chevron size-3.5" aria-hidden="true" />
              </button>
              {menu === 'buyers' && <section id={panelId('buyers')} aria-label="Покупателям" className="sr-mega sr-buyer-panel" onPointerEnter={hoverKeep}>
                <div className="sr-mega__inner"><BuyerLinks onNavigate={closeMenu} /></div>
              </section>}
            </li>
          </ul>
        </nav>

        <HeaderSearch onCatalogClick={mobileOpen ? closeMenu : undefined} />
        <div className="sr-header__tools">
          <div className="sr-header__contact">
            <CitySwitch className="sr-header__city" />
            <PhoneLink className="sr-header__phone" />
          </div>
          <KpLink to={`/${variantId}/request`} className="sr-header__kp" />
          <Button to={`/${variantId}/request`} variant="primary" size="sm" className="sr-header__cta">
            Заявка на подбор
          </Button>
          <button
            type="button"
            className="sr-icon-btn sr-header__burger"
            {...triggerProps('mobile')}
            aria-label={mobileOpen ? 'Закрыть меню' : 'Меню'}
            onClick={toggleDrawer}
          >
            <span className="sr-menu-icon" aria-hidden="true"><i /><i /><i /></span>
          </button>
        </div>
      </div>

      {menu === 'catalog' ? <CatalogPanel id={panelId('catalog')} variantId={variantId} directions={directions} onNavigate={closeMenu} onPointerEnter={hoverKeep} /> : null}
      {mobileOpen ? <MobileMenu id={panelId('mobile')} variantId={variantId} items={items} directions={directions} onClose={closeMenu} /> : null}
    </div>
  );
}
