import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { sampleProducts } from '../../core/catalog/showroom.js';
import { getRepresentativeOffices } from '../../core/catalog/index.js';
import { installBrowserStubs, renderApp, resetStores } from '../../core/pages/test-utils.jsx';
import { submitRequest } from '../../core/request/index.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
vi.mock('../../core/request/submit.js', async importOriginal => ({
  ...await importOriginal(), submitRequest: vi.fn(async () => ({ ok: true, demo: true })),
}));
installBrowserStubs();
afterEach(() => { cleanup(); vi.clearAllMocks(); });
afterAll(() => vi.unstubAllEnvs());

it.each(['/showroom', '/showroom/contacts', '/showroom/request'])(
  'показывает владельца и ИНН в подвале %s',
  async path => {
    await renderApp(path);
    const footer = await screen.findByRole('contentinfo');
    expect(within(footer).getByText('Сайт «ДВК СТИЛЬ» является официальным сайтом ООО «ДВК ЭЛИТ» (ИНН 7817113879).')).toBeTruthy();
    expect(within(footer).getByText(/не является публичной офертой/)).toBeTruthy();
  }
);

it('не отмечает услуги из старого запроса, смены вкладки или предыдущего посещения', async () => {
  const key = 'dvk-showroom-quote-options-v1';
  const legacy = JSON.stringify({ assembly: true, delivery: true, customerType: 'company' });
  localStorage.setItem(key, legacy);
  await resetStores();
  await renderApp('/showroom/request');
  await screen.findByLabelText('Сборка');
  const services = () => ['Сборка', 'Доставка'].map(name => screen.getByLabelText(name).checked);
  expect(services()).toEqual([false, false]);
  fireEvent.click(screen.getByLabelText('Доставка'));
  fireEvent.click(screen.getByLabelText('Физлицо'));
  expect(JSON.parse(localStorage.getItem(key))).toEqual({ customerType: 'individual' });
  localStorage.setItem(key, legacy);
  fireEvent(window, new StorageEvent('storage', { key, newValue: legacy }));
  expect(services()).toEqual([false, true]);
  expect(screen.getByLabelText('Юрлицо').checked).toBe(true);
  cleanup();
  await renderApp('/showroom/request?form=detailed');
  await screen.findByLabelText('Сборка');
  expect(services()).toEqual([false, false]);
  localStorage.removeItem(key);
});

it('передаёт только выбранную услугу в подробном запросе и сбрасывает её после отправки', async () => {
  await resetStores();
  await renderApp('/showroom/request?form=detailed');
  fireEvent.click(await screen.findByLabelText('Доставка'));
  const form = within(document.querySelector('.sr-detailed'));
  for (const name of [/Ритейл и экспозиция/, /Аптеки/, /Как можно скорее/]) {
    fireEvent.click(await form.findByRole('radio', { name }));
    fireEvent.click(form.getByRole('button', { name: /Далее/ }));
  }
  fireEvent.change(form.getByLabelText('Имя'), { target: { value: 'Анна' } });
  fireEvent.change(form.getByLabelText('Телефон'), { target: { value: '9123456789' } });
  fireEvent.click(form.getByRole('checkbox', { name: /Подтвердите, что вы человек/ }));
  fireEvent.click(form.getByRole('checkbox', { name: /Согласен на обработку/ }));
  await act(async () => { fireEvent.click(form.getByRole('button', { name: 'Подготовить письмо' })); });
  expect(submitRequest).toHaveBeenCalledWith(expect.objectContaining({
    quoteOptions: expect.objectContaining({ assembly: false, delivery: true }),
  }), undefined);
  expect(screen.getByLabelText('Доставка').checked).toBe(false);
});

it('передаёт в быструю заявку текущую подборку после редактирования корзины и переключения формы', async () => {
  const [first, second, removed] = sampleProducts;
  await resetStores([[first.id, 1], [second.id, 2], [removed.id, 1]]);
  await renderApp('/showroom/request');
  const quick = await screen.findByRole('radio', { name: 'Быстрая заявка' });
  expect(quick.checked).toBe(true);
  fireEvent.click(screen.getByLabelText('Сборка'));
  fireEvent.click(screen.getByLabelText('Доставка'));
  fireEvent.click(screen.getByLabelText('Физлицо'));
  fireEvent.click(screen.getByLabelText('Юрлицо'));
  expect(screen.getByLabelText('Физлицо').checked).toBe(false);
  const name = screen.getByLabelText('Ваше имя');
  fireEvent.change(name, { target: { value: 'Проверка' } });
  await act(async () => { fireEvent.click(screen.getByRole('radio', { name: 'Подробный подбор' })); });
  expect(screen.getByText('Какое направление вас интересует?').closest('[hidden]')).toBeNull();
  for (const label of ['Сборка', 'Доставка', 'Юрлицо']) expect(screen.getByLabelText(label).checked).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Убрать из запроса: ' + removed.name }));
  const quantity = screen.getByRole('group', { name: 'Количество: ' + first.name });
  fireEvent.click(within(quantity).getByRole('button', { name: 'Увеличить количество' }));
  await act(async () => { fireEvent.click(quick); });
  expect(screen.getByLabelText('Ваше имя').value).toBe('Проверка');
  expect(screen.getByText('В заявку войдут товары (2)').closest('[hidden]')).toBeNull();
  fireEvent.change(screen.getByLabelText('Телефон или почта'), { target: { value: 'test@example.invalid' } });
  fireEvent.click(screen.getByRole('checkbox', { name: /Подтвердите, что вы человек/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Я соглашаюсь/ }));
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Подготовить письмо' })); });
  expect(submitRequest).toHaveBeenCalledOnce();
  expect(submitRequest).toHaveBeenCalledWith(expect.objectContaining({
    email: 'test@example.invalid',
    quoteOptions: { assembly: true, delivery: true, customerType: 'company' },
    items: [first, second].map(product => ({ id: product.id, name: product.name, qty: 2, sourceUrl: product.sourceUrl })),
  }));
  for (const label of ['Сборка', 'Доставка']) expect(screen.getByLabelText(label).checked).toBe(false);
});

it('в каталоге на ПК открывает обратный звонок и готовит письмо в выбранный офис даже при общем номере', async () => {
  await resetStores();
  await renderApp('/showroom/catalog/skameyki/');
  const region = await screen.findByRole('region', { name: /Куда позвонить/ });
  const rows = within(region).getAllByRole('listitem');
  expect(rows).toHaveLength(4);
  for (const row of rows) {
    const city = within(row).getByRole('heading').textContent;
    const recipient = row.querySelector('a[href^="mailto:"]').getAttribute('href');
    const call = within(row).getByRole('button', { name: /^Обратный звонок,/ });
    fireEvent.click(call);
    const dialog = within(screen.getByRole('dialog', { name: 'Обратный звонок' }));
    fireEvent.change(dialog.getByLabelText('Ваше имя'), { target: { value: 'Проверка' } });
    fireEvent.change(dialog.getByLabelText('Ваш телефон'), { target: { value: '+7 (999) 000-00-00' } });
    fireEvent.click(dialog.getByRole('checkbox', { name: /Подтвердите, что вы человек/ }));
    fireEvent.click(dialog.getByRole('checkbox', { name: /Я соглашаюсь/ }));
    await act(async () => { fireEvent.click(dialog.getByRole('button', { name: 'Подготовить письмо' })); });
    expect(submitRequest).toHaveBeenLastCalledWith(expect.objectContaining({ city, officePhone: call.textContent }));
    const letter = dialog.getByRole('link', { name: 'Открыть письмо' });
    expect(letter.getAttribute('href').split('?')[0]).toBe(recipient);
    fireEvent.click(dialog.getByRole('button', { name: 'Закрыть' }));
    expect(document.activeElement).toBe(call);
  }
});

it('показывает региональные представительства сразу после Санкт-Петербурга на главной и на странице контактов', async () => {
  await resetStores();
  await renderApp('/showroom');
  const offices = await screen.findByRole('list', { name: 'Контакты офисов' });
  const cities = () => within(offices).getAllByRole('heading').map(heading => heading.textContent);
  const regional = getRepresentativeOffices();
  expect(regional.map(office => office.label)).toEqual(['Краснодар', 'Южно-Сахалинск']);
  function checkRegionalPhones(block) {
    const calls = within(block).getAllByRole('button', { name: /^Обратный звонок, \+7 \(9(31|91)\)/ });
    expect(calls.map(button => button.textContent)).toEqual(['+7 (931) 236-70-23', '+7 (991) 815-58-40']);
  }
  function checkOrder() {
    const labels = cities();
    const index = labels.indexOf('Санкт-Петербург');
    expect(index).toBeGreaterThanOrEqual(0);
    expect(labels.slice(index + 1, index + 3)).toEqual(['Краснодар', 'Южно-Сахалинск']);
    for (const office of regional) checkRegionalPhones(within(offices).getByText(office.address).closest('li'));
  }
  checkOrder();
  const header = document.querySelector('.sr-header__bar');
  fireEvent.click(within(header).getByRole('button', { name: 'Москва' }));
  checkOrder();
  cleanup();
  await renderApp('/showroom/contacts');
  const spb = within(await screen.findByRole('region', { name: 'Санкт-Петербург' }));
  expect(document.querySelector('.sr-footer__copyright').textContent).toBe('ДВК Стиль © 1998 - ' + new Date().getFullYear());
  expect(document.querySelectorAll('main .sr-address-map')).toHaveLength(5);
  expect(document.querySelectorAll('main .office-map')).toHaveLength(0);
  fireEvent.click(spb.getByRole('button', { name: /Карта и схема/ }));
  const mapUrl = new URL(spb.getByRole('link', { name: /Открыть в Яндекс Картах/ }).href);
  expect(mapUrl.searchParams.get('pt')).toBe('30.5992,59.7478,pm2rdm');
  expect(mapUrl.searchParams.get('ll')).toBe('30.5992,59.7478');
  for (const office of regional) {
    const block = await screen.findByRole('region', { name: office.label });
    checkRegionalPhones(block);
    expect(within(block).getByText(office.address.slice(office.label.length + 2), { selector: 'p', exact: false })).toBeTruthy();
    expect(within(block).getByText('Пн-пт 09:30 - 17:30')).toBeTruthy();
    expect(within(block).getByText('Суббота и воскресенье - выходные')).toBeTruthy();
    expect(within(block).getByRole('link', { name: office.emails[0] }).getAttribute('href')).toBe('mailto:' + office.emails[0]);
  }
});

it('открывает Яндекс Карты только по запросу и ставит ту же метку, что и в ссылке каждого адреса', async () => {
  await resetStores();
  await renderApp('/showroom/contacts');
  await screen.findByRole('region', { name: 'Санкт-Петербург' });
  const maps = within(document.querySelector('main')).getAllByRole('button', { name: /Показать на карте|Карта и схема/ });
  expect(maps).toHaveLength(5);
  for (const button of maps) {
    const map = document.getElementById(button.getAttribute('aria-controls'));
    const address = button.textContent.split(' · ')[1];
    expect(map.querySelector('iframe')).toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const link = new URL(within(map).getByRole('link', { name: /Открыть в Яндекс Картах/ }).href);
    const widget = new URL(within(map).getByTitle(`Яндекс Карты · ${address}`).src);
    expect(widget.origin + widget.pathname).toBe('https://yandex.ru/map-widget/v1/');
    expect(widget.searchParams.get('ll')).toBe(link.searchParams.get('ll'));
    expect(widget.searchParams.get('pt')).toBe(link.searchParams.get('pt'));
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(map.querySelector('iframe')).toBeNull();
  }
});

it('только в контактах V3 оставляет один блок мессенджеров и компактный подвал', async () => {
  await resetStores();
  await renderApp('/showroom/contacts/');
  await screen.findByRole('region', { name: 'Санкт-Петербург' });
  const main = within(document.querySelector('main'));
  const messengers = main.getByRole('group', { name: 'Мессенджеры' });
  expect(within(messengers).getAllByRole('link').map(a => a.textContent.trim())).toEqual(['Telegram', 'WhatsApp', 'MAX']);
  expect(main.getByText('+7 (950) 013-79-14')).toBeTruthy();
  expect(main.queryByText('Заявка на подбор')).toBeNull();
  const footer = document.querySelector('footer');
  expect(footer.querySelector('.sr-footer__cities, .sr-footer__top, .v2-messengers')).toBeNull();
  expect(within(footer).getByRole('link', { name: /Заявка на подбор/ }).getAttribute('href')).toBe('/showroom#demo-request');
  fireEvent.click(main.getByRole('button', { name: 'Краснодар' }));
  expect(document.activeElement.textContent).toBe('Краснодар');
  await act(async () => { fireEvent.click(within(footer).getByRole('link', { name: 'Весь каталог' })); });
  await screen.findByRole('heading', { name: 'Площадки' });
  expect(screen.getByTestId('location').textContent).toMatch(/^\/showroom\/catalog\/?$/);
  expect(document.querySelector('footer .sr-footer__top')).toBeTruthy();
  expect(document.querySelectorAll('footer .sr-footer__cities .v2-messengers')).toHaveLength(2);
  expect(document.querySelector('footer .sr-footer__help')).toBeNull();
});
