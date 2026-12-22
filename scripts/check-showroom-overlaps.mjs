// node scripts/check-showroom-overlaps.mjs http://localhost:5173/dvk-demo/v4/#/showroom
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const root = (process.argv[2] ?? 'http://localhost:5173/dvk-demo/v4/#/showroom').replace(/\/$/, '');
const watch = '/catalog/yuvelirnoe-torgovoe-oborudovanie/vitrina-dlya-chasov-vchyu-23/';
const sizes = [[1632, 910], [1366, 668], [1200, 768], [1100, 768], [1024, 768], [768, 1024], [390, 844], [320, 640], [844, 390]];
const browser = await puppeteer.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

async function checkPage(page, width, withNotice) {
  const issues = await page.evaluate(async ({ width, withNotice }) => {
    const problems = [];
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    const viewport = document.querySelector('[data-page-scroll]') ?? document.scrollingElement;
    const header = rect('.sr-header');
    const tools = rect('.sr-header__tools');
    const notice = document.querySelector('.sr-cookie-notice');
    const description = rect('.sr-museum__description');
    const photo = rect('.sr-museum__photo');
    if (viewport.scrollWidth > viewport.clientWidth + 1 || tools.right > viewport.clientWidth) problems.push('ширина шапки или страницы');
    if (Boolean(notice) !== withNotice) problems.push('видимость cookie');
    function checkNotice() {
      if (!notice) return;
      const box = notice.getBoundingClientRect();
      if (Math.abs(box.bottom - innerHeight) > 1 || Math.abs(box.top - viewport.getBoundingClientRect().bottom) > 1 ||
          notice.scrollWidth > notice.clientWidth + 1 || window.scrollY !== 0) problems.push('границы уведомления');
      for (const action of notice.querySelectorAll('button, a')) {
        const r = action.getBoundingClientRect();
        if (r.top < box.top || r.bottom > box.bottom || !action.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) {
          problems.push('действие ' + action.textContent);
        }
      }
    }
    checkNotice();
    if (width >= 768) {
      if (description.left < photo.right || description.top < rect('.sr-museum__summary').bottom) problems.push('колонки карточки');
    } else if (description.top < rect('.sr-buy-links').bottom) problems.push('описание пересекает ссылки');
    if (width === 1632 && description.bottom > viewport.clientHeight) problems.push('описание ВЧЮ-23 на первом экране');

    const back = document.querySelector('.sr-back-to-top');
    for (const fraction of [.45, 1]) {
      viewport.scrollTo({ top: (viewport.scrollHeight - viewport.clientHeight) * fraction, behavior: 'instant' });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const b = back.getBoundingClientRect();
      checkNotice();
      if (viewport.scrollTop <= 0 || b.bottom > viewport.clientHeight + 1) problems.push('прокрутка страницы');
      if (fraction === 1 && Math.abs(rect('.sr-footer').bottom - viewport.clientHeight) > 1) problems.push('низ подвала');
      if (!back.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))) problems.push('кнопка возврата недоступна');
      if (width <= 1099) {
        if (b.bottom > header.bottom || b.left < rect('.sr-site-search').right) problems.push('кнопка возврата и поиск');
      } else if (b.left < rect('.sr-museum__item').right || b.right > viewport.clientWidth) problems.push('кнопка возврата выходит за поле');
    }
    return problems;
  }, { width, withNotice });
  assert.deepEqual(issues, [], width + ' px — ' + issues.join(', '));
  await page.click('.sr-back-to-top');
  await page.waitForFunction(() => (document.querySelector('[data-page-scroll]') ?? document.scrollingElement).scrollTop === 0 && document.activeElement?.id === 'sr-page-start');
}

try {
  for (const [width, height] of sizes) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    const mobile = width < 600 || height < 500;
    await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto(root + watch, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#museum-description p');
    await page.evaluate(() => document.fonts.ready);
    if (width === 1632) {
      await page.keyboard.press('PageDown');
      await page.waitForFunction(async () => {
        const pane = document.querySelector('[data-page-scroll]');
        const top = pane.scrollTop;
        if (top < 100) return false;
        // Home во время плавной прокрутки в браузере может быть пропущен.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return pane.scrollTop === top;
      }, { timeout: 3500 });
      await page.keyboard.press('Home');
      await page.waitForFunction(() => document.querySelector('[data-page-scroll]').scrollTop === 0, { timeout: 3500 });
    }
    await checkPage(page, width, true);
    const delivery = '.sr-buy-links a[href*="transportnye-uslugi"]';
    const linkTop = () => page.$eval(delivery, link => link.getBoundingClientRect().top);
    let before;
    if (width === 390) {
      await page.$eval(delivery, link => link.scrollIntoView({ block: 'center' }));
      before = await linkTop();
      await page.click(delivery);
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Транспортные услуги');
    }
    if (width === 1366) {
      await page.$eval('#museum-description', el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    }
    const scrollBefore = await page.$eval('[data-page-scroll]', el => el.scrollTop);
    await page.click('.sr-cookie-actions .sr-btn--secondary');
    await page.waitForSelector('.sr-cookie-notice', { hidden: true });
    if (width === 1366) {
      assert.ok(scrollBefore > 0 && Math.abs(await page.evaluate(() => window.scrollY) - scrollBefore) <= 1,
        'выбор cookie сохраняет место чтения описания');
      await page.click('.sr-back-to-top');
      await page.waitForFunction(() => window.scrollY === 0);
    }
    if (before != null) {
      await page.goBack();
      await page.waitForSelector('#museum-description p');
      assert.ok(Math.abs((await linkTop()) - before) <= 1, 'после выбора cookie возврат к той же строке');
      await page.click('.sr-back-to-top');
      await page.waitForFunction(() => window.scrollY === 0);
    }
    await checkPage(page, width, false);
    console.log(width + '×' + height + ' — карточка, уведомление и возврат наверх');
    await context.close();
  }

  // Рабочая область небольшого ноутбука при масштабе 400%.
  const page = await browser.newPage();
  await page.setViewport({ width: 342, height: 167 });
  await page.goto(root + watch, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#museum-description p');
  await page.evaluate(() => document.fonts.ready);
  const readable = await page.evaluate(() => {
    const text = document.querySelector('#museum-description p');
    text.scrollIntoView({ block: 'start', behavior: 'instant' });
    const bar = document.querySelector('.sr-cookie-notice');
    const box = bar.getBoundingClientRect();
    const start = text.getBoundingClientRect().top;
    return document.querySelector('.sr-header').getBoundingClientRect().bottom <= start &&
      start >= -1 && box.top - start >= 2 * parseFloat(getComputedStyle(text).lineHeight) &&
      bar.scrollHeight <= bar.clientHeight + 1 && Math.abs(box.bottom - innerHeight) <= 1;
  });
  assert.ok(readable, 'при сильном увеличении можно прочесть описание и увидеть все кнопки cookie');
  console.log('342×167 — прокрутка шапки и чтение описания при увеличении');
} finally {
  await browser.close();
}
