import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { sampleProducts } from '../../core/catalog/showroom.js';
import { getRepresentativeOffices } from '../../core/catalog/index.js';
import { installBrowserStubs, renderApp, resetStores } from '../../core/pages/test-utils.jsx';
import { submitRequest } from '../../core/request/index.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
vi.mock('../../core/request/index.js', async importOriginal => ({
  ...await importOriginal(), submitRequest: vi.fn(async () => ({ ok: true, demo: true })),
}));
installBrowserStubs();
afterEach(() => { cleanup(); vi.clearAllMocks(); });
afterAll(() => vi.unstubAllEnvs());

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
});

it('показывает региональные представительства сразу после Санкт-Петербурга на главной и на странице контактов', async () => {
  await resetStores();
  await renderApp('/showroom');
  const offices = await screen.findByRole('list', { name: 'Контакты офисов' });
  const cities = () => within(offices).getAllByRole('heading').map(heading => heading.textContent);
  const regional = getRepresentativeOffices();
  expect(regional.map(office => office.label)).toEqual(['Краснодар', 'Южно-Сахалинск']);
  function checkOrder() {
    const labels = cities();
    const index = labels.indexOf('Санкт-Петербург');
    expect(index).toBeGreaterThanOrEqual(0);
    expect(labels.slice(index + 1, index + 3)).toEqual(['Краснодар', 'Южно-Сахалинск']);
    for (const office of regional) expect(within(offices).getByText(office.address)).toBeTruthy();
  }
  checkOrder();
  const header = document.querySelector('.sr-header__bar');
  fireEvent.click(within(header).getByRole('button', { name: 'Москва' }));
  checkOrder();
  cleanup();
  await renderApp('/showroom/contacts');
  for (const office of regional) {
    const block = await screen.findByRole('region', { name: office.label });
    expect(within(block).getByText(office.address)).toBeTruthy();
    expect(within(block).getByRole('link', { name: office.emails[0] }).getAttribute('href')).toBe('mailto:' + office.emails[0]);
  }
});
