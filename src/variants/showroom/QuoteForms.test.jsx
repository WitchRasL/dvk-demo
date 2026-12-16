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
  await act(async () => { fireEvent.click(form.getByRole('button', { name: 'Отправить заявку' })); });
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
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Отправить запрос КП' })); });
  expect(submitRequest).toHaveBeenCalledOnce();
  expect(submitRequest).toHaveBeenCalledWith(expect.objectContaining({
    email: 'test@example.invalid',
    quoteOptions: { assembly: true, delivery: true, customerType: 'company' },
    items: [first, second].map(product => ({ id: product.id, name: product.name, qty: 2, sourceUrl: product.sourceUrl })),
  }));
  for (const label of ['Сборка', 'Доставка']) expect(screen.getByLabelText(label).checked).toBe(false);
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
  const mapUrl = new URL(spb.getAllByRole('link', { name: /Открыть в Яндекс Картах/ })[0].href);
  expect(mapUrl.searchParams.get('pt')).toBe('30.5992,59.7478,pm2rdm');
  expect(mapUrl.searchParams.get('ll')).toBe('30.5992,59.7478');
  for (const office of regional) {
    const block = await screen.findByRole('region', { name: office.label });
    checkRegionalPhones(block);
    expect(within(block).getByText(office.address)).toBeTruthy();
    expect(within(block).getByRole('link', { name: office.emails[0] }).getAttribute('href')).toBe('mailto:' + office.emails[0]);
  }
});

it('открывает Яндекс Карты только по запросу и ставит ту же метку, что и в ссылке каждого адреса', async () => {
  await resetStores();
  await renderApp('/showroom/contacts');
  await screen.findByRole('region', { name: 'Санкт-Петербург' });
  const maps = document.querySelectorAll('main .sr-address-map');
  expect(maps).toHaveLength(5);
  for (const map of maps) {
    const row = within(map.closest('dd'));
    const address = map.closest('dd').querySelector('.contacts-city__address').textContent;
    const link = new URL(row.getByRole('link', { name: /Открыть в Яндекс Картах/ }).href);
    expect(map.querySelector('iframe')).toBeNull();
    map.open = true;
    fireEvent(map, new Event('toggle'));
    const widget = new URL(row.getByTitle(`Яндекс Карты · ${address}`).src);
    expect(widget.origin + widget.pathname).toBe('https://yandex.ru/map-widget/v1/');
    expect(widget.searchParams.get('ll')).toBe(link.searchParams.get('ll'));
    expect(widget.searchParams.get('pt')).toBe(link.searchParams.get('pt'));
    map.open = false;
    fireEvent(map, new Event('toggle'));
    expect(map.querySelector('iframe')).toBeNull();
  }
});
