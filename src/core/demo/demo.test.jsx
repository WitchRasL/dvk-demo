// Режим показа «только главная» (VITE_DEMO=home): ссылка заказчику открывает одну страницу — главную «Шоурума».
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp, resetStores } from '../pages/test-utils.jsx';
import { DEMO_REQUEST_ID, internalPath, isDemoHome, isHomeOnlyDemo, isRequestPath } from './demo.js';

installBrowserStubs();
beforeEach(() => resetStores());
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

const location = () => screen.getByTestId('location').textContent;

describe('адреса режима показа', () => {
  it('внутренняя ссылка — путь маршрута, внешняя — null', () => {
    expect(internalPath('#/showroom/catalog?industry=pharmacy')).toBe('/showroom/catalog');
    expect(internalPath('/showroom/')).toBe('/showroom');
    expect(internalPath('#/')).toBe('/');
    expect(internalPath('tel:+78124619751')).toBeNull();
    expect(internalPath('https://example.com/')).toBeNull();
    expect(internalPath('//example.com/')).toBeNull();
  });

  it('главная — корень и главная «Шоурума»; заявка — страница заявки любого варианта', () => {
    expect(isDemoHome('/')).toBe(true);
    expect(isDemoHome('/showroom')).toBe(true);
    expect(isDemoHome('/ral')).toBe(false);
    expect(isDemoHome('/showroom/catalog')).toBe(false);
    expect(isRequestPath('/showroom/request')).toBe(true);
    expect(isRequestPath('/showroom/projects')).toBe(false);
  });

  it('без переменной режим выключен: сайт полный', async () => {
    expect(isHomeOnlyDemo()).toBe(false);
    await renderApp('/showroom/about');
    await screen.findByRole('heading', { level: 1 });
    expect(location()).toBe('/showroom/about');
    expect(document.querySelector('.vs')).toBeTruthy();
  });
});

describe('режим показа включён', () => {
  beforeEach(() => vi.stubEnv('VITE_DEMO', 'home'));

  it('показывает верхний экран при открытии и повторном переходе на главную по логотипу', async () => {
    window.scrollTo.mockClear();
    await renderApp('/showroom');
    const toTop = { top: 0, left: 0, behavior: 'instant' };
    expect(window.scrollTo).toHaveBeenCalledWith(toTop);
    window.scrollTo.mockClear();
    fireEvent.click(document.querySelector('.sr-header__logo'));
    expect(window.scrollTo).toHaveBeenCalledWith(toTop);
    window.scrollTo.mockClear();
    fireEvent(window, new Event('pageshow'));
    expect(window.scrollTo).toHaveBeenCalledWith(toTop);
  });

  it('предлагает ссылки уже с первой буквы, переключает регион и закрывается по Escape', async () => {
    await renderApp('/showroom');
    const field = await screen.findByRole('searchbox', { name: 'Поиск по сайту' });
    const suggestions = () => within(field.closest('form'));
    fireEvent.change(field, { target: { value: 'в' } });
    expect(suggestions().getAllByRole('link').length).toBeGreaterThan(1);
    fireEvent.change(field, { target: { value: 'ВЕРСТ' } });
    const result = () => suggestions().getByRole('link', { name: /Металлические верстаки/ });
    // WebKit can blur the field before it sends the click to a suggestion.
    fireEvent.blur(field, { relatedTarget: null });
    expect(result().getAttribute('href')).toBe('https://dvk-style.ru/catalog/verstaki/');
    fireEvent.click(within(document.querySelector('.sr-header')).getByRole('button', { name: 'Москва', exact: true }));
    fireEvent.focus(field);
    expect(result().getAttribute('href')).toBe('https://msk.dvk-style.ru/catalog/verstaki/');
    fireEvent.keyDown(field, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(result());
    fireEvent.keyDown(result(), { key: 'Escape' });
    expect(suggestions().queryAllByRole('link')).toHaveLength(0);
    expect(document.activeElement).toBe(field);
  });

  it.each(['/', '/showroom/catalog', '/showroom/product/torgovyy-modul-tmd-3210', '/ral', '/blueprint/projects', '/нет-такого'])(
    'адрес %s возвращает на главную «Шоурума»',
    async (path) => {
      await renderApp(path);
      await screen.findByRole('heading', { level: 1 });
      expect(location()).toBe('/showroom');
    },
  );

  it('открывает МВП-12 по адресу товара и сохраняет модель в подборке при возврате на главную', async () => {
    await renderApp('/showroom/catalog/vitriny-dlya-muzeya/');
    const categorySearch = await screen.findByPlaceholderText('Название или модель');
    fireEvent.change(categorySearch, { target: { value: 'мвп12' } });
    const productPath = screen.getByRole('link', { name: 'Музейная витрина МВП-12' }).getAttribute('href');
    expect(productPath).toBe('/showroom/catalog/muzeynoe-oborudovanie/muzeynaya-vitrina-mvp-12/');
    cleanup();
    await renderApp(productPath);
    await screen.findByRole('heading', { name: 'Музейная витрина МВП-12', level: 1 });
    fireEvent.click(screen.getByRole('button', { name: 'Добавить в запрос КП' }));
    fireEvent.click(screen.getByRole('link', { name: /Открыть запрос КП/ }));
    const selection = await screen.findByRole('heading', { name: 'Ваша подборка' });
    expect(within(selection.closest('section')).getByRole('link', { name: 'Музейная витрина МВП-12' }).getAttribute('href')).toBe(productPath);
  });

  it('на главной нет переключателя вариантов, панели твиков и быстрого просмотра', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    expect(document.querySelector('.vs')).toBeNull();
    expect(screen.queryByRole('button', { name: /Быстрый просмотр/ })).toBeNull();
  });

  it('с главной открываются точные страницы каталога, музея и товаров', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    expect(document.querySelector('.sr-showcase__head a').href).toBe('https://dvk-style.ru/catalog/');
    const museumTile = document.querySelector('[data-section="museum-equipment"] a');
    expect(museumTile.getAttribute('href')).toBe('/showroom/catalog/vitriny-dlya-muzeya/');
    expect(museumTile.textContent).toContain('85');
    expect(document.querySelector('.sr-card__name a').href).toContain('/vitrina-dlya-chasov-vchyu-23/');
  });

  it('«Заявка на подбор» прокручивает к блоку заявки на главной, телефон на ПК открывает обратный звонок', async () => {
    await renderApp('/showroom');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    const target = document.getElementById(DEMO_REQUEST_ID);
    expect(target).toBeTruthy();
    target.scrollIntoView.mockClear();
    fireEvent.click(within(hero).getAllByRole('link', { name: /Подобрать оборудование/ })[0]);
    expect(location()).toBe('/showroom');
    expect(target.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.demo-notice').textContent).toBe('');

    fireEvent.click(within(hero).getByRole('button', { name: 'Обратный звонок, +7 (812) 461-97-51' }));
    const callback = within(screen.getByRole('dialog', { name: 'Обратный звонок' }));
    expect(callback.getByLabelText('Ваш телефон').required).toBe(true);
    fireEvent.click(callback.getByRole('button', { name: 'Закрыть' }));
    fireEvent.click(within(hero).getByRole('button', { name: 'Быстрая заявка' }));
    expect(screen.getByRole('dialog', { name: 'Быстрая заявка' })).toBeTruthy();
  });

  it.each([
    ['iPhone в альбомной ориентации', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', true],
    ['телефон Android', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131 Mobile Safari/537.36', true],
    ['планшет Android', 'Mozilla/5.0 (Linux; Android 14; SM-X700) Chrome/131 Safari/537.36', false],
    ['iPad', 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', false],
  ])('телефон в шапке открывает нужное действие: %s', async (_, userAgent, canDial) => {
    const agent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    try {
      await renderApp('/showroom');
      await screen.findByRole('heading', { level: 1 });
      const header = document.querySelector('.sr-header');
      if (canDial) {
        expect(header.querySelector('a[href="tel:+78124619751"]')).toBeTruthy();
      } else {
        fireEvent.click(within(header).getAllByRole('button', { name: /Обратный звонок/ })[0]);
        expect(within(screen.getByRole('dialog', { name: 'Обратный звонок' })).getByLabelText('Ваш телефон').type).toBe('tel');
      }
    } finally { agent.mockRestore(); }
  });

  it('кнопки ведут в чаты компании', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    for (const group of screen.getAllByRole('group', { name: 'Мессенджеры' })) {
      expect(group.textContent).toContain('+7 950 013-79-14');
      const links = within(group);
      expect(links.getByRole('link', { name: 'Telegram' }).href).toBe('https://t.me/Dvkstyleru');
      expect(links.getByRole('link', { name: 'WhatsApp' }).href).toBe('https://wa.me/message/PBY7SE2G5JQZO1');
      expect(links.getByRole('link', { name: 'MAX' }).href).toBe('https://max.ru/u/f9LHodD0cOKK9TGGOjGa_IT9XC4YVYHSTMTtdOIxgR3mbUpDLhD8208KDe8');
    }
  });

  it('показывает карту во всю секцию, а выбор города оставляет в увеличенной карте', async () => {
    await renderApp('/showroom');
    const section = await screen.findByRole('region', { name: 'География наших заказчиков' });
    expect(within(section).queryByRole('link')).toBeNull();
    expect(within(section).queryByRole('combobox')).toBeNull();
    expect(section.querySelector('details')).toBeNull();
    expect(section.querySelector('.sr-atlas').firstElementChild).toBe(section.querySelector('.sr-atlas-canvas'));
    const modal = section.querySelector('dialog');
    modal.showModal = () => { modal.open = true; }; // jsdom has no native modal top layer.
    fireEvent.click(within(section).getByRole('button', { name: 'Открыть карту крупнее' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Большая карта заказчиков' }));
    const city = dialog.getByRole('combobox', { name: 'Населённый пункт' });
    expect(within(city).getAllByRole('option').length).toBe(75);
    for (const name of ['Владивосток', 'Яр-Сале', 'Тигиль']) {
      fireEvent.change(city, { target: { value: within(city).getByRole('option', { name }).value } });
      expect(section.querySelector('.sr-geo-pin').textContent).toBe(name);
    }
    expect(modal.querySelector('[data-place="' + city.value + '"] title').textContent).toContain('название определено');
    fireEvent.click(dialog.getByRole('button', { name: 'Вся карта' }));
    expect(section.querySelector('.sr-atlas-canvas').dataset.zoom).toBe('1');
    expect(section.querySelectorAll('.sr-atlas-label').length).toBeGreaterThan(5);
  });

  it('случайное закрытие быстрой заявки сохраняет заполненные поля до отправки', async () => {
    await renderApp('/showroom');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    const open = within(hero).getByRole('button', { name: 'Быстрая заявка' });
    const panel = () => within(screen.getByRole('dialog', { name: 'Быстрая заявка' }));
    fireEvent.click(open);
    fireEvent.change(panel().getByLabelText('Ваше имя'), { target: { value: 'Анна' } });
    fireEvent.change(panel().getByLabelText('Телефон или почта'), { target: { value: 'buyer@example.test' } });
    fireEvent.click(panel().getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(open);
    expect(panel().getByLabelText('Ваше имя').value).toBe('Анна');
    expect(panel().getByLabelText('Телефон или почта').value).toBe('buyer@example.test');
  });
});
