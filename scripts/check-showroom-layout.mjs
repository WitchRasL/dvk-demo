// Проверка опубликованной V3, V4 или локального превью в Chrome.
// node scripts/check-showroom-layout.mjs [URL]
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const url = process.argv[2] ?? 'http://localhost:5173/dvk-demo/#/showroom';
const browser = await puppeteer.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: 'chrome' });
const sizes = [[1632, 910], [1440, 900], [1920, 1080], [2560, 1080], [3440, 1440],
  [1536, 747], [1366, 768], [1366, 668], [1280, 720], [1280, 600], [1024, 600], [1024, 768],
  [1023, 768], [980, 1850], [768, 1024], [768, 600], [390, 844], [320, 700], [844, 390]];
const previousVersion = new URL(url).pathname.split('/').includes('v3');

async function backToTopAt(page, fraction) {
  return page.evaluate(async (fraction) => {
    const root = document.querySelector('[data-page-scroll]') ?? document.scrollingElement;
    root.scrollTo({ top: (root.scrollHeight - root.clientHeight) * fraction, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const control = document.querySelector('.sr-back-to-top');
    const privacy = document.querySelector('.sr-footer__base a[target="_blank"]');
    const search = document.querySelector('.sr-site-search');
    const center = element => {
      const { top, height } = element.getBoundingClientRect();
      return top + height / 2;
    };
    return {
      button: center(control), privacy: center(privacy),
      compact: Boolean(document.querySelector('.sr-cookie-reopen')) && innerWidth <= 1099,
      search: center(search), gap: control.getBoundingClientRect().left - search.getBoundingClientRect().right,
      visible: !control.disabled && getComputedStyle(control).visibility === 'visible',
    };
  }, fraction);
}

try {
  const page = await browser.newPage();
  for (const [width, height] of sizes) {
    const phone = width < 600 || height < 500;
    await page.setViewport({ width, height, isMobile: phone, hasTouch: phone });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('.v3-media video')?.videoWidth > 0);
    await page.evaluate(() => document.fonts.ready);
    const data = await page.evaluate(() => {
      const get = selector => document.querySelector(selector);
      const root = document.querySelector('[data-page-scroll]') ?? document.scrollingElement;
      const video = get('.v3-media video');
      const poster = get('.v3-media img');
      const rect = element => element.getBoundingClientRect().toJSON();
      return {
        ratio: video.videoWidth / video.videoHeight,
        fits: [video, poster].map(el => getComputedStyle(el).objectFit),
        frame: rect(video), poster: rect(poster), header: rect(get('.sr-header')),
        logo: rect(get('.sr-header__logo')), tools: rect(get('.sr-header__tools')),
        heading: rect(get('#sr-trust-title')), logos: rect(get('#sr-client-list')),
        firstLogo: rect(get('#sr-client-list li')), controls: rect(get('.sr-client-controls')),
        marks: [...document.querySelectorAll('.sr-section-mark')].map(mark => ({
          id: mark.closest('h2')?.id, ...rect(mark),
        })),
        directions: [...document.querySelectorAll('.v3-console .v2-directions a')].map(link => ({
          title: rect(link.querySelector('strong')), caption: rect(link.querySelector('span')),
        })),
        noticeTop: get('.sr-cookie-notice')?.getBoundingClientRect().top ?? innerHeight,
        projects: [...document.querySelectorAll('.sr-projects__grid .sr-proj__media')].map(rect),
        viewport: root.clientWidth, pageWidth: root.scrollWidth, height: root.clientHeight,
      };
    });
    const { frame, heading, logos } = data;
    const close = (actual, expected, what) => assert.ok(Math.abs(actual - expected) <= 1,
      width + '×' + height + ' ' + what + ': ' + actual + ' / ' + expected);
    assert.deepEqual(data.fits, ['contain', 'contain']);
    assert.equal(data.ratio, 16 / 9);
    close(frame.height, frame.width / data.ratio, 'пропорции ролика');
    for (const edge of ['top', 'left', 'bottom', 'right']) close(data.poster[edge], frame[edge], 'постер ' + edge);
    assert.ok(frame.top >= data.header.bottom - 1 && frame.bottom <= data.height + 1, 'высота видимого кадра');
    assert.ok(frame.left >= -1 && frame.right <= data.viewport + 1, 'ширина видимого кадра');
    close(data.pageWidth, data.viewport, 'ширина страницы');
    close(heading.left, data.viewport - heading.right, 'равные боковые поля');
    assert.ok(heading.left >= 12 && heading.left <= 65, 'рабочая область занимает ширину окна');
    close(data.logo.left, heading.left, 'общая левая граница шапки и разделов');
    close(data.tools.right, heading.right, 'общая правая граница шапки и разделов');
    for (const edge of ['left', 'right']) {
      close(logos[edge], heading[edge], 'граница галереи ' + edge);
      close(data.controls[edge], heading[edge], 'кнопки галереи ' + edge);
    }
    close(data.firstLogo.left, heading.left, 'первая плашка');
    if (previousVersion) {
      assert.ok(data.marks.length >= 9, 'знаки заголовков V3, включая карту');
    } else {
      assert.deepEqual(data.marks.map(mark => mark.id), ['sr-cycle-title', 'sr-projects-title', 'sr-trust-title']);
      assert.ok(data.marks[2].bottom <= logos.top, 'знак над галереей заказчиков');
      if (width >= 768 && height >= 600) {
        assert.equal(data.directions.length, 3);
        for (const { title, caption } of data.directions) {
          assert.ok(title.height > 0 && caption.height > 0 && caption.top >= title.bottom,
            'у каждого направления видна подпись под заголовком');
          assert.ok(caption.bottom + 8 <= Math.min(data.height, data.noticeTop),
            width + '×' + height + ' — подписи должны быть видны над cookie без прокрутки');
        }
      }
    }
    for (const mark of data.marks) {
      assert.ok(mark.width > 0 && mark.height > 0, 'видимый знак у заголовка');
      close(mark.left, data.marks[0].left, 'левая граница знака у заголовка');
      close(mark.right, data.marks[0].right, 'правая граница знака у заголовка');
    }
    const [museum, shop, pharmacy, playground, workshop] = data.projects;
    if (width >= 1024) {
      close(museum.top, shop.top, 'верх фотографий музея и дьюти-фри');
      close(museum.bottom, pharmacy.bottom, 'низ фотографий музея и аптеки');
      close(playground.bottom, workshop.bottom, 'низ фотографий нижнего ряда');
    } else {
      for (const project of data.projects) {
        close(project.top, museum.top, 'верх фотографии в ленте');
        close(project.bottom, museum.bottom, 'низ фотографии в ленте');
      }
    }
    const middle = await backToTopAt(page, .5);
    const footer = await backToTopAt(page, 1);
    const upward = await backToTopAt(page, .25);
    assert.ok(middle.visible && footer.visible && upward.visible, 'кнопка видна при прокрутке в обе стороны');
    for (const point of [middle, footer, upward]) {
      if (point.compact) {
        close(point.button, point.search, 'уровень кнопки в строке поиска');
        assert.ok(point.gap >= 0, 'кнопка не перекрывает поисковую строку');
      } else {
        close(point.button, footer.privacy, 'уровень кнопки напротив ссылки на политику');
      }
    }
    await page.click('.sr-back-to-top');
    await page.waitForFunction(() => (document.querySelector('[data-page-scroll]') ?? document.scrollingElement).scrollTop === 0 && document.activeElement?.id === 'sr-page-start');
    console.log(width + '×' + height + ' — проверены кадр 16:9, поля, фотографии проектов и положение кнопки «Наверх»');
  }
} finally {
  await browser.close();
}
