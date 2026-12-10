// Геометрия двух заявок зависит от содержимого четырёх офисов и проверяется в настоящем браузере.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const url = process.argv[2] ?? 'http://localhost:5173/dvk-demo/v3/#/showroom';
const quick = '#demo-request .v3-quick-inline';
const detailed = '.sr-request__form .sr-detailed';
const sizes = [[1440, 900], [1920, 1080], [1280, 800], [1024, 768], [1023, 768], [768, 1024], [390, 844], [320, 700]];

async function click(page, selector) {
  await page.$eval(selector, element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.click(selector);
}

async function measure(page, width, step, expanded = false) {
  const values = await page.evaluate((quickSelector, detailSelector) => {
    const rect = element => element.getBoundingClientRect();
    const card = document.querySelector(quickSelector);
    const form = document.querySelector(detailSelector);
    const offices = document.querySelector('#sr-offices');
    const officeRows = [...offices.children];
    const first = rect(officeRows[0].querySelector('h3'));
    const last = rect(officeRows.at(-1).lastElementChild);
    const top = rect(card), bottom = rect(form);
    const submit = rect(form.querySelector('button[type="submit"]'));
    const stepBody = form.querySelector('.quiz-step');
    const officeGap = parseFloat(getComputedStyle(offices).rowGap);
    const officeSpacing = officeRows.slice(1).map((row, i) => rect(row).top - rect(officeRows[i]).bottom - officeGap);
    return {
      offices: officeRows.length, startsTogether: top.top - first.top, endsTogether: bottom.bottom - last.bottom,
      quick: top.height, detailed: bottom.height, gap: bottom.top - top.bottom, contacts: last.bottom - first.top,
      officeSpacing, officesAfterForms: rect(offices).top >= bottom.bottom,
      buttonsInside: submit.top >= bottom.top && submit.bottom <= bottom.bottom + 1,
      horizontal: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      overflow: Math.max(card.scrollHeight - card.clientHeight, stepBody.scrollHeight - stepBody.clientHeight),
    };
  }, quick, detailed);
  const label = width + ' px, ' + step;
  assert.equal(values.offices, 4, label + ' — число офисов');
  assert.ok(values.gap > 0 && values.buttonsInside && values.horizontal <= 1, label + ' — поля и кнопки в границах формы');
  if (width >= 1024) {
    for (const delta of [values.startsTogether, values.endsTogether, values.detailed - 2 * values.quick, ...values.officeSpacing]) {
      assert.ok(Math.abs(delta) <= 1, label + ' — пропорции и границы адресов, отклонение ' + delta);
    }
  } else {
    assert.ok(values.officesAfterForms, label + ' — обе формы до адресов');
  }
  if (!expanded || width < 1024) assert.ok(values.overflow <= 1, label + ' — содержимое целиком видно');
  return values;
}

async function checkForms(page, width) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(detailed + ' input[name="quiz-direction"]');
  await page.evaluate(() => document.fonts.ready);
  const first = await measure(page, width, 'Направление');
  const shortList = width === 1280;
  const direction = shortList ? 'input[value="Металлическая мебель"]' : '.quiz-option:last-child input';
  await click(page, detailed + ' ' + direction);
  await click(page, detailed + ' button[type="submit"]');
  const object = detailed + ' [name="quiz-object"]';
  await page.waitForSelector(object);
  await measure(page, width, 'Объект');
  if (shortList) {
    await click(page, object);
  } else {
    const value = await page.$eval(object, select => select.options[1].value);
    await page.select(object, value);
  }
  await click(page, detailed + ' button[type="submit"]');
  await page.waitForSelector(detailed + ' input[name="quiz-timing"]');
  await measure(page, width, 'Сроки');
  await click(page, detailed + ' input[name="quiz-timing"]');
  await click(page, detailed + ' button[type="submit"]');
  await page.waitForSelector(detailed + ' input[type="tel"]');
  const back = detailed + ' .quiz-step-nav button';
  const placement = await page.$eval(back, button => {
    const r = button.getBoundingClientRect(), photo = button.nextElementSibling.getBoundingClientRect();
    const center = el => (el.top + el.bottom) / 2;
    return { beforePhoto: r.right <= photo.left + 1, sameRow: Math.abs(center(r) - center(photo)) < 3,
      visible: document.elementFromPoint((r.left + r.right) / 2, center(r))?.closest('button') === button };
  });
  assert.deepEqual(placement, { beforePhoto: true, sameRow: true, visible: true }, width + ' px — кнопка «Назад» рядом с фото и видна после перехода');
  await page.focus(back);
  await page.keyboard.press('Enter');
  await page.waitForSelector(detailed + ' input[name="quiz-timing"]:checked');
  await click(page, detailed + ' button[type="submit"]');
  await page.waitForSelector(detailed + ' input[type="tel"]');
  await measure(page, width, 'Контакты');

  await click(page, quick + ' .v2-add-note');
  const city = detailed + ' .quiz-contact-fields select';
  await page.select(city, await page.$eval(city, select => select.options[select.length - 1].value));
  await page.waitForSelector(detailed + ' [autocomplete="address-level2"]');
  await click(page, detailed + ' .quiz-extras summary');
  await page.waitForSelector(detailed + ' input[type="file"]', { visible: true });
  await page.$eval(detailed + ' input[type="file"]', input => {
    const files = new DataTransfer();
    files.items.add(new File(['%PDF-1.4'], 'plan.pdf', { type: 'application/pdf' }));
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.waitForSelector(detailed + ' .quiz-extras button', { visible: true });
  await measure(page, width, 'Комментарий, план и другой город', true);
  await click(page, detailed + ' .quiz-extras button');
  assert.equal(await page.$eval(detailed + ' input[type="file"]', input => input.files.length), 0);
  await click(page, detailed + ' button[type="submit"]');
  await page.waitForSelector(detailed + ' input[aria-invalid="true"]');
  await measure(page, width, 'Подсказки у незаполненных полей', true);

  await click(page, '.sr-showcase__list li:first-child .sr-card__actions button');
  await click(page, quick + ' .v3-quick-selection');
  await page.waitForFunction(() => document.activeElement?.id === 'sr-kp-review');
  assert.ok(await page.$eval('#sr-kp-review', review =>
    review.querySelectorAll('.kp-list li').length === 1 &&
    review.getBoundingClientRect().top >= document.querySelector('.sr-request__form').getBoundingClientRect().bottom - 1));
  const withItems = await measure(page, width, 'Товары в подборке', true);
  if (width >= 1024) assert.ok(Math.abs(withItems.contacts - first.contacts) <= 1, 'Товары и ошибки не раздвигают адреса');
  const size = value => Math.round(value);
  console.log(width + ' px — ' + size(first.quick) + ' + ' + size(first.gap) + ' + ' + size(first.detailed) +
    ' px, проверены четыре шага, необязательные поля и подборка КП');
}

const browser = await puppeteer.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
try {
  for (const [width, height] of sizes) {
    const context = await browser.createBrowserContext();
    const page = await context.newPage();
    await page.setViewport({ width, height, isMobile: width < 600, hasTouch: width < 600 });
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await checkForms(page, width);
    await context.close();
  }
} finally {
  await browser.close();
}
