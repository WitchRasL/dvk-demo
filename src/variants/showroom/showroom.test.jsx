// Контракт варианта «Шоурум»: heroConfig (ролик, фазы, пояснения из данных), первый экран главной, шапка.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import company from '../../data/company.json';
import projects from '../../data/projects.json';
import products from '../../data/products.json';
import { getProduct } from '../../core/catalog/index.js';
import { IMAGE_WIDTHS } from '../../lib/images.js';
import { installBrowserStubs, renderApp, resetStores } from '../../core/pages/test-utils.jsx';
import { HERO_FRAME, HERO_LAMPS, frameToStage } from './hero-config.js';
import showroom from './index.jsx';
import {
  HERO_PHOTOS,
  INDUSTRY_PHOTOS,
  PRODUCT_PHOTOS,
  PROJECT_PHOTOS,
  TILE_PHOTOS,
  TWEAK_DEFAULTS,
  sanitizeTweaks,
} from './tweaks/photos.js';
import { TWEAKS_STORAGE_KEY } from './tweaks/store.jsx';

installBrowserStubs();
beforeEach(() => {
  localStorage.removeItem(TWEAKS_STORAGE_KEY);
  return resetStores();
});
afterEach(cleanup);

// Шапка сайта — первый <header> в документе (шапки внутренних страниц тоже <header>, но внутри main).
const siteHeader = () => screen.getAllByRole('banner')[0];
const norm = (text) => String(text).replace(/\s+/g, ' ').trim();
const stripDot = (text) => norm(text).replace(/\.$/, '');

/** Все строки из company.json и projects.json — пояснения hero могут брать текст только отсюда. */
function collectStrings(value, out = new Set()) {
  if (typeof value === 'string') out.add(stripDot(value));
  else if (Array.isArray(value)) value.forEach((item) => collectStrings(item, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((item) => collectStrings(item, out));
  return out;
}
const DATA_STRINGS = [...collectStrings([company, projects])];
/** Текст — строка данных или её фраза целиком (например, вторая фраза описания проекта). */
const fromData = (text) => text.includes('[уточнить]') || DATA_STRINGS.some((value) => value.includes(stripDot(text)));

describe('heroConfig «Шоурума»', () => {
  const { heroConfig } = showroom;

  it('ролик лежит в media/showroom, постер — первый кадр ролика рядом с ним, есть версия для телефона', () => {
    expect(heroConfig.sources.desktop).toBe('media/showroom/island-loop.mp4');
    expect(heroConfig.sources.mobile).toBe('media/showroom/island-loop-mobile.mp4');
    expect(heroConfig.poster.src).toBe('media/showroom/island-loop-poster.webp');
    for (const file of [heroConfig.sources.desktop, heroConfig.sources.mobile, heroConfig.sources.portrait, heroConfig.poster.src]) {
      expect(existsSync(resolve(process.cwd(), 'public', file)), `${file} лежит в public`).toBe(true);
    }
    expect(heroConfig.poster.alt.length).toBeGreaterThan(0);
    // R06: закреплённая сцена 300–400vh, на телефоне 200–250vh
    expect(heroConfig.lengthVh).toBeGreaterThanOrEqual(300);
    expect(heroConfig.lengthVh).toBeLessThanOrEqual(400);
    expect(heroConfig.mobileLengthVh).toBeGreaterThanOrEqual(200);
    expect(heroConfig.mobileLengthVh).toBeLessThanOrEqual(250);
  });

  it('фазы «Проектирование / Производство / Монтаж» идут подряд и покрывают весь ролик', () => {
    const { phases } = heroConfig;
    expect(phases.map((phase) => phase.label.toUpperCase())).toEqual(['ПРОЕКТИРОВАНИЕ', 'ПРОИЗВОДСТВО', 'МОНТАЖ']);
    expect(phases[0].from).toBe(0);
    expect(phases[phases.length - 1].to).toBe(1);
    phases.slice(1).forEach((phase, index) => expect(phase.from).toBe(phases[index].to));
  });

  it('4–6 пояснений: каждое на своём отрезке внутри фазы, в точке кадра, текст — факт из данных', () => {
    const { callouts, phases } = heroConfig;
    expect(callouts.length).toBeGreaterThanOrEqual(4);
    expect(callouts.length).toBeLessThanOrEqual(6);
    expect(new Set(callouts.map((callout) => callout.id)).size).toBe(callouts.length);
    const sorted = [...callouts].sort((a, b) => a.from - b.from);
    sorted.forEach((callout, index) => {
      expect(callout.from).toBeGreaterThanOrEqual(0);
      expect(callout.to).toBeLessThanOrEqual(1);
      expect(callout.to).toBeGreaterThan(callout.from);
      if (index > 0) expect(callout.from, `${callout.id} не перекрывает соседа`).toBeGreaterThanOrEqual(sorted[index - 1].to);
      for (const axis of ['x', 'y']) {
        expect(callout[axis]).toBeGreaterThan(0);
        expect(callout[axis]).toBeLessThan(1);
      }
      const phase = phases.find((item) => callout.from >= item.from && callout.to <= item.to);
      expect(phase, `${callout.id} внутри одной фазы`).toBeTruthy();
      expect(norm(callout.title).length).toBeGreaterThan(0);
      expect(fromData(callout.text), `«${callout.text}» есть в данных`).toBe(true);
    });
  });

  it('показывает полный кадр 16:9 и удерживает подсказки на его деталях', () => {
    // Ролик 1920×1080 (16:9). Сцена тех же пропорций — точка на месте.
    expect(HERO_FRAME).toEqual({ width: 1920, height: 1080 });
    const same = frameToStage({ x: 0.25, y: 0.4 }, { width: 1280, height: 720 });
    expect(same.x).toBeCloseTo(0.25, 5);
    expect(same.y).toBeCloseTo(0.4, 5);
    expect(same.visible).toBe(true);
    // В сцене 1440×900 кадр занимает 1440×810 с полями по 45 px.
    const desktop = frameToStage({ x: 0.89, y: 0.37 }, { width: 1440, height: 900 });
    expect(desktop.x).toBeCloseTo(0.89, 5);
    expect(desktop.y).toBeCloseTo((45 + .37 * 810) / 900, 5);
    expect(desktop.visible).toBe(true);
    const wide = { width: 1920, height: 800 };
    const left = frameToStage({ x: 0, y: .25 }, wide);
    expect(left.x).toBeCloseTo((1920 - 800 * 16 / 9) / 2 / 1920, 5);
    expect(left.y).toBeCloseTo(.25, 5);
    for (const stage of [wide, { width: 980, height: 1700 }, { width: 390, height: 844 }]) {
      for (const x of [0, 1]) for (const y of [0, 1]) {
        expect(frameToStage({ x, y }, stage).visible).toBe(true);
      }
    }
  });

  it('светильники заглушки зажигаются по скроллу справа налево и к середине ролика горят все', () => {
    const byTime = [...HERO_LAMPS].sort((a, b) => a.at - b.at);
    expect(byTime.length).toBeGreaterThanOrEqual(3);
    byTime.forEach((lamp, index) => {
      expect(lamp.at, `${lamp.id} зажигается по скроллу, а не с загрузки`).toBeGreaterThan(0);
      expect(lamp.at).toBeLessThanOrEqual(0.5); // к середине ролика зал освещён
      if (index > 0) expect(lamp.x, `${lamp.id} левее предыдущего`).toBeLessThanOrEqual(byTime[index - 1].x);
    });
  });
});

describe('главная «Шоурума»', () => {
  it('показывает фирменный знак только у полного цикла, проектов и заказчиков', async () => {
    const { container } = await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const marks = [...container.querySelectorAll('.sr-section-mark')];
    expect(marks.map(mark => mark.closest('h2')?.id)).toEqual([
      'sr-cycle-title', 'sr-projects-title', 'sr-trust-title',
    ]);
  });

  it('ролик зациклен, на видео доступны направления, этапы и обе формы', async () => {
    const { container } = await renderApp('/showroom');
    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(norm(h1.textContent)).toBe('Проектируем, производим и монтируем');
    const main = container.querySelector('main');
    const hero = h1.closest('section');
    const equipment = within(hero).getByRole('link', { name: 'Подобрать оборудование' });
    const quickRequest = within(hero).getByRole('button', { name: 'Быстрая заявка' });
    expect(equipment.getAttribute('href')).toBe('#demo-request');
    expect(equipment.classList.contains('sr-btn--secondary')).toBe(true);
    expect(quickRequest.classList.contains('sr-btn--primary')).toBe(true);
    expect(hero.querySelector('button[aria-label="Обратный звонок, +7 (812) 461-97-51"]')).toBeTruthy();
    expect(hero.querySelector('.v2-poster').getAttribute('src')).toContain('media/showroom/island-loop-poster.webp');
    expect(within(within(hero).getByRole('navigation', { name: 'Направления' })).getAllByRole('link')).toHaveLength(3);
    const movie = hero.querySelector('video');
    expect(movie.preload).toBe('auto');
    expect(movie.autoplay).toBe(true);
    expect(movie.loop).toBe(true);
    expect(movie.controls).toBe(false);
    expect(movie.muted && movie.playsInline).toBe(true);
    expect(movie.getAttribute('src')).toContain('media/showroom/island-loop.mp4');
    expect(hero.querySelector('.v3-stage nav')).toBeTruthy();
    expect(within(hero).queryByText('Как мы работаем')).toBeNull();
    const promise = within(hero).getByText(company.promise);
    expect(quickRequest.compareDocumentPosition(promise) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const phases = within(hero).getByRole('group', { name: 'Этапы работы на видео' });
    expect(promise.compareDocumentPosition(phases) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(phases).getAllByRole('button').map(step => step.textContent))
      .toEqual(showroom.heroConfig.phases.map(phase => phase.label));
    fireEvent.click(quickRequest);
    const dialog = screen.getByRole('dialog', { name: 'Быстрая заявка' });
    expect(within(dialog).getByRole('heading', { name: 'Быстрая заявка' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть', exact: true }));
    expect(document.activeElement).toBe(quickRequest);
    const inlineForm = screen.getByRole('heading', { name: 'Проще обсудить с менеджером?' }).parentElement;
    expect(within(inlineForm).getByText('Быстрая заявка')).toBeTruthy();

    // R09: главная — 6–8 экранов
    const screens = main.querySelectorAll(':scope > section');
    expect(screens.length).toBeGreaterThanOrEqual(6);
    expect(screens.length).toBeLessThanOrEqual(9);
    const faq = within(main).getByRole('region', { name: 'Частые вопросы' });
    const questions = within(faq).getAllByRole('button');
    expect(questions[0].getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(questions[1]);
    expect(questions[0].getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(questions[1].getAttribute('aria-controls')).hidden).toBe(false);
  });

  it.each([
    { width: 390, film: 'island-loop-mobile.mp4', poster: 'island-loop-poster-mobile.webp', subtitle: '- от витрины до детской площадки, по всей России' },
    { width: 980, film: 'island-loop.mp4', poster: 'island-loop-poster.webp', subtitle: 'От витрины до детской площадки, по всей России.' },
  ])('на вертикальном экране шириной $width берёт широкий кадр и текст выбранного режима', async ({ width, film, poster, subtitle }) => {
    const original = window.matchMedia;
    window.matchMedia = query => ({
      matches: query === '(orientation: portrait)' || query === '(max-width: 1100px) and (orientation: portrait)'
        || (width < 768 && ['(width < 768px)', '(width < 768px) and (orientation: portrait)', '(max-width: 767px)'].includes(query)),
      addEventListener() {}, removeEventListener() {},
    });
    try {
      await renderApp('/showroom');
      const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
      const video = hero.querySelector('video');
      expect(video.src.split('/').pop()).toBe(film);
      expect(video.poster.split('/').pop()).toBe(poster);
      expect(hero.querySelector('.v2-intro-copy').textContent).toBe(subtitle);
    } finally { window.matchMedia = original; }
  });

  it('подменяет недоступный MP4 и даёт повторить загрузку после ошибки обоих форматов', async () => {
    await renderApp('/showroom');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    const video = hero.querySelector('video');
    Object.defineProperty(video, 'error', { value: { code: 4 }, configurable: true });
    fireEvent.error(video);
    expect(video.src).toMatch(/island-loop\.webm$/);
    fireEvent.error(video);
    expect(video.hidden).toBe(true);
    fireEvent.click(within(hero).getByText('Повторить'));
    expect(video.hidden).toBe(false);
    expect(video.src).toMatch(/island-loop\.mp4$/);
  });

  it('при запрете автозапуска предлагает начать воспроизведение одним нажатием', async () => {
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockRejectedValueOnce(new DOMException('Gesture required', 'NotAllowedError'));
    await renderApp('/showroom');
    const button = (await screen.findByText('Включить видео')).closest('button');
    const calls = play.mock.calls.length;
    fireEvent.click(button);
    expect(play.mock.calls.length).toBeGreaterThan(calls);
    fireEvent.playing(document.querySelector('.v3-media video'));
    expect(button.getAttribute('aria-label')).toBe('Приостановить видео и подсказки');
  });

  it('показ подсказок следует за видео, этапы доступны вручную, прокрутка не перематывает кадр', async () => {
    await renderApp('/showroom');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    const movie = hero.querySelector('video');
    Object.defineProperty(movie, 'duration', { value: 15 });
    for (const [time, note] of [[3, 'design'], [10, 'measure'], [14.9, null], [2, 'production'], [10, 'install']]) {
      movie.currentTime = time;
      fireEvent.timeUpdate(movie);
      expect(hero.querySelector('[data-note]')?.dataset.note ?? null).toBe(note);
      fireEvent.scroll(window);
      expect(movie.currentTime).toBe(time);
    }
    fireEvent.click(within(hero).getByRole('button', { name: 'Проектирование' }));
    expect(hero.querySelector('[data-note]').dataset.note).toBe('design');
    expect(movie.currentTime).toBeCloseTo(1.2);
  });

  it('каталог-витрина: товары с «В запрос КП» трёх направлений, кнопка кладёт товар в запрос', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const showcase = screen.getByRole('heading', { level: 2, name: /Каталог под подсветкой/ }).closest('section');
    const names = within(showcase).getAllByRole('article').map((card) => within(card).getByRole('heading').textContent);
    // названия выводятся с ёлочками вместо прямых кавычек
    expect(names.some((name) => name.includes('"'))).toBe(false);
    expect(names).toContain('Игровой комплекс МГМ-78 «Кораблик»');
    const links = [...showcase.querySelectorAll('article h3 a')];
    const directionsShown = new Set(links.map(link => getProduct(link.getAttribute('href').split('/').pop())?.direction));
    expect(names.length).toBeGreaterThanOrEqual(6);
    expect([...directionsShown].sort()).toEqual(['landscape', 'metal', 'retail']);

    fireEvent.click(within(showcase).getAllByRole('button', { name: /В запрос КП/ })[0]);
    expect(JSON.parse(localStorage.getItem('dvk-kp-v1')).length).toBe(1);
  });
});

describe('твики: выбор фото главной', () => {
  const stored = () => JSON.parse(localStorage.getItem(TWEAKS_STORAGE_KEY));
  const openPanel = () => {
    const toggle = screen.getByRole('button', { name: 'Твики' });
    fireEvent.click(toggle);
    return screen.getByRole('complementary', { name: /Твики/ });
  };

  it('у каждого кадра набора есть файлы всех размеров', () => {
    const missing = [];
    for (const photo of HERO_PHOTOS) {
      for (const path of [`${photo.base}-800.webp`, `${photo.base}-1600.webp`, photo.src]) {
        if (!existsSync(resolve(process.cwd(), 'public', path))) missing.push(path);
      }
    }
    for (const photo of [INDUSTRY_PHOTOS, TILE_PHOTOS, PRODUCT_PHOTOS, PROJECT_PHOTOS].flatMap((set) => Object.values(set))) {
      for (const width of photo.widths ?? IMAGE_WIDTHS) {
        const path = `${photo.base}-${width}.webp`;
        if (!existsSync(resolve(process.cwd(), 'public', path))) missing.push(path);
      }
    }
    expect(missing).toEqual([]);
    expect(HERO_PHOTOS.length).toBeGreaterThanOrEqual(6);
  });

  it('сохранённый выбор приводится к допустимому: чужие значения заменяются значениями по умолчанию', () => {
    expect(sanitizeTweaks(null)).toEqual(TWEAK_DEFAULTS);
    expect(sanitizeTweaks({ tile: 'h4' }).tile).toBe(TWEAK_DEFAULTS.tile);
    expect(sanitizeTweaks({ hero: 'h3', tile: 'нет такого', industries: 'site', лишнее: 1 })).toEqual({ ...TWEAK_DEFAULTS, hero: 'h3', industries: 'site' });
  });

  it('выбор кадра в панели меняет hero и запоминается', async () => {
    await renderApp('/showroom');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    const panel = openPanel();
    const group = within(panel).getByRole('group', { name: 'Кадр hero' });
    expect(within(group).getAllByRole('radio')).toHaveLength(HERO_PHOTOS.length + 1);

    fireEvent.click(within(group).getByRole('radio', { name: /H3/ }));
    expect(hero.querySelector('.v2-poster').alt).toBe(HERO_PHOTOS.find(photo => photo.id === 'h3').alt);
    expect(hero.querySelector('.v2-poster').getAttribute('src')).toContain('hero-h3-2400.webp');
    expect(stored().hero).toBe('h3');
    expect(within(panel).getByText(/hero H3/)).toBeTruthy();

    expect(hero.querySelector('video')).toBeNull();

    fireEvent.click(within(panel).getByRole('button', { name: 'Сбросить' }));
    expect(stored()).toEqual(TWEAK_DEFAULTS);
    expect(hero.querySelector('video').loop).toBe(true);
    expect(hero.querySelector('.v2-poster').getAttribute('src')).toContain('island-loop-poster.webp');
  });

  it('сохранённый кадр-кандидат заменяет ролик фотографией с описанием', async () => {
    localStorage.setItem(TWEAKS_STORAGE_KEY, JSON.stringify({ hero: 'h5' }));
    await renderApp('/showroom');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest('section');
    expect(hero.querySelector('.v2-poster').alt).toBe(HERO_PHOTOS.find(photo => photo.id === 'h5').alt);
    expect(hero.querySelector('video')).toBeNull();
    expect(hero.querySelector('.v2-poster').getAttribute('src')).toContain('hero-h5-2400.webp');
  });

  it('отрасли показывают подпись проекта только при выборе фотографии этого проекта', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const industries = screen.getByRole('heading', { level: 2, name: /Решения для вашего/ }).closest('section');
    expect(within(industries).getAllByRole('tab').slice(0, 3).map(tab => tab.textContent))
      .toEqual(['Музеи и выставки', 'Торговое оборудование', 'Островки в ТЦ']);
    const caption = () => industries.querySelector('figcaption')?.textContent;
    expect(caption()).toBeUndefined();
    expect(industries.querySelector('figure img').getAttribute('src')).toContain('images/gen/showroom/industry-museums');

    const panel = openPanel();
    fireEvent.click(within(within(panel).getByRole('group', { name: 'Фото отраслей' })).getByRole('radio', { name: 'С сайта' }));
    expect(caption()).toMatch(/объект ДВК$/);
    expect(stored().industries).toBe('site');
  });

  it('по умолчанию главная показывает оформленные фотографии без служебных подписей', async () => {
    const { container } = await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const fromSite = [...container.querySelectorAll('main img')]
      .map((image) => image.getAttribute('src'))
      .filter((src) => !['images/gen/showroom/', 'media/showroom/', 'images/company/'].some((own) => src.includes(own)));
    expect(fromSite).toEqual([]);
    const main = container.querySelector('main');
    const copy = [main.textContent, ...[...main.querySelectorAll('img')].map(img => img.alt)].join(' ');
    expect(copy).not.toMatch(/визуализац|не объект/iu);
  });

  it('витрина и проекты переключаются на исходные фото тех же товаров и объектов', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const showcase = screen.getByRole('heading', { level: 2, name: /Каталог под подсветкой/ }).closest('section');
    const projectsScreen = screen.getByRole('heading', { level: 2, name: /Объекты, где свет/ }).closest('section');
    const sources = (section) => [...section.querySelectorAll('img')].map((image) => image.getAttribute('src'));
    expect(sources(showcase).filter(src => src.includes('images/gen/showroom/product-'))).toHaveLength(6);
    const slide = within(showcase).getByRole('heading', { name: 'Детская горка Г-713 «Средневековье»' }).closest('article');
    expect(sources(slide)[0]).toContain('product-g713');
    expect(within(slide).getByText('по запросу')).toBeTruthy();
    expect(sources(projectsScreen).every((src) => src.includes('images/gen/showroom/project-'))).toBe(true);
    // карточка остаётся карточкой товара: название и цена — из данных
    expect(within(showcase).getByRole('heading', { name: 'Игровой комплекс МГМ-78 «Кораблик»' })).toBeTruthy();

    const panel = openPanel();
    fireEvent.click(within(within(panel).getByRole('group', { name: 'Каталог-витрина' })).getByRole('radio', { name: 'С сайта' }));
    fireEvent.click(within(within(panel).getByRole('group', { name: 'Проекты' })).getByRole('radio', { name: 'С сайта' }));
    expect(sources(showcase).some((src) => src.includes('images/gen/'))).toBe(false);
    expect(sources(projectsScreen).some((src) => src.includes('images/gen/'))).toBe(false);
    expect(sources(slide)[0]).toContain('detskaya-gorka-g-713-srednevekove');
    expect(stored()).toMatchObject({ catalog: 'site', projects: 'site' });
  });

  it('плитки ритейла показывают музейные витрины, торговое оборудование и торговые островки', async () => {
    const { container } = await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const tiles = [...container.querySelectorAll('#bay-retail .sr-tile')];
    expect(tiles.map(tile => tile.dataset.section)).toEqual(['museum-equipment', 'trade-equipment', 'trade-islands']);
    expect(tiles[0].classList.contains('sr-tile--lg')).toBe(true);
    const images = () => tiles.map(tile => tile.querySelector('img').getAttribute('src'));
    expect(images()).toEqual(tiles.map(tile => expect.stringContaining(TILE_PHOTOS[tile.dataset.section].base)));

    const rows = container.querySelector('#bay-landscape .sr-bay__more');
    expect(within(rows).getByRole('link', { name: /Детские городки/ }).getAttribute('href')).toContain('/playgrounds/play-towns');
    const panel = openPanel();
    fireEvent.click(within(within(panel).getByRole('group', { name: /Плитки/ })).getByRole('radio', { name: 'С сайта' }));
    expect(images().every(src => !src.includes('images/gen/'))).toBe(true);
  });
});

describe('тексты и порядок экранов главной', () => {
  it('для посетителя нет слов о прототипе, госзаказ — один факт без повтора, быстрая заявка идёт перед подробным подбором', async () => {
    const { container } = await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const mainText = container.querySelector('main').textContent;
    expect(mainText).not.toMatch(/с сайта dvk-style\.ru|на dvk-style\.ru|из раздела проектов dvk-style\.ru/i);
    expect([...container.querySelectorAll('#sr-hero-title > span')].map(line => line.textContent)).toEqual(['Проектируем,', 'производим', 'и монтируем']);
    expect(/в прототипе/i.test(mainText), 'в текстах главной нет слов о прототипе').toBe(false);
    expect(/равного веса/i.test(mainText), 'в текстах главной нет языка брифа').toBe(false);

    const gov = screen.getByRole('region', { name: 'Госзаказ и тендеры' });
    expect(gov.textContent.match(/Более 9 лет/g)).toHaveLength(1);
    expect(within(gov).getAllByText(/тендер/i).length).toBeGreaterThanOrEqual(1);

    const request = screen.getByRole('heading', { level: 2, name: /Бесплатный подбор/ }).closest('section');
    const quick = within(request).getByRole('region', { name: 'Быстрая заявка' });
    const quiz = request.querySelector('.sr-detailed .quiz');
    expect(quick.compareDocumentPosition(quiz) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const places = request.querySelector('.sr-request__places');
    expect(quiz && places).toBeTruthy();
    // DOCUMENT_POSITION_FOLLOWING: площадки идут в документе после квиза
    expect(quiz.compareDocumentPosition(places) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('шапка «Шоурума»', () => {
  it('в мобильном меню логотип и кнопка закрытия остаются теми же элементами шапки', async () => {
    await renderApp('/showroom');
    await screen.findByRole('heading', { level: 1 });
    const header = siteHeader();
    const logo = within(header).getByRole('link', { name: 'ДВК Стиль - на главную' });
    const toggle = within(header).getByRole('button', { name: 'Меню' });
    fireEvent.click(toggle);
    const menu = screen.getByRole('dialog', { name: 'Меню' });
    expect(within(menu).getByRole('link', { name: 'ДВК Стиль - на главную' })).toBe(logo);
    expect(within(menu).getByRole('button', { name: 'Закрыть меню' })).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(toggle, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Меню' })).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('переключатель города меняет телефон в шапке', async () => {
    await renderApp('/showroom/about');
    await screen.findByRole('heading', { level: 1 });
    const banner = siteHeader();
    expect(within(banner).getAllByRole('button', { name: 'Санкт-Петербург' })[0]).toBeTruthy();
    expect(banner.querySelector('form[role="search"]').action).toBe('https://dvk-style.ru/search/');
    expect(banner.querySelector('button[aria-label="Обратный звонок, +7 (812) 461-97-51"]')).toBeTruthy();
    fireEvent.click(within(banner).getAllByRole('button', { name: 'Москва' })[0]);
    expect(banner.querySelector('form[role="search"]').action).toBe('https://msk.dvk-style.ru/search/');
    expect(banner.querySelector('button[aria-label="Обратный звонок, +7 (495) 268-15-21"]')).toBeTruthy();
    expect(banner.querySelector('button[aria-label="Обратный звонок, +7 (812) 461-97-51"]')).toBeNull();
  });

  it('счётчик запроса КП ведёт на страницу запроса и показывает число позиций', async () => {
    await resetStores([[products[0].id, 2], [products[1].id, 1]]);
    await renderApp('/showroom/about');
    await screen.findByRole('heading', { level: 1 });
    const link = within(siteHeader()).getAllByRole('link', { name: /Корзина запроса/ })[0];
    expect(link.getAttribute('href')).toBe('/showroom/request');
    expect(link.textContent).toMatch(/2/);
  });

  it('мега-меню «Каталог»: три направления равного веса с разделами', async () => {
    await renderApp('/showroom/about');
    await screen.findByRole('heading', { level: 1 });
    const banner = siteHeader();
    const toggle = within(banner).getAllByRole('button', { name: 'Каталог' })[0];
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const menu = within(banner).getByRole('region', { name: 'Каталог по направлениям' });
    for (const [name, slug] of [
      ['Ритейл и экспозиция', 'retail'],
      ['Благоустройство', 'landscape'],
      ['Металлическая мебель', 'metal'],
    ]) {
      expect(within(menu).getByRole('link', { name }).getAttribute('href')).toBe(`/showroom/catalog/${slug}`);
    }
    expect(within(menu).getByRole('link', { name: /Детские игровые площадки/ }).getAttribute('href')).toBe('/showroom/catalog/landscape/playgrounds');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
