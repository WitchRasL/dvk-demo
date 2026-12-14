import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('показывает «Подробнее» после таблицы и сохраняет цену при добавлении HARD в КП', async () => {
  await renderApp('/showroom/catalog/tyazhelye-modulnye-shkafy-serii-hard/shkaf-instrumentalnyy-hard-2000-062000/');
  const specs = within(await screen.findByRole('region', { name: 'Характеристики' }));
  const more = specs.getByRole('button', { name: 'Подробнее' });
  const table = specs.getByRole('table');
  expect(table.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(more);
  expect(specs.getByText('Вес, кг')).toBeTruthy();
  const article = within(screen.getByRole('heading', { level: 1 }).closest('article'));
  fireEvent.click(article.getByRole('button', { name: 'Добавить в запрос КП' }));
  expect(article.getByText(/64\s460 ₽/)).toBeTruthy();
  expect(article.getByLabelText('Прежняя цена').textContent).toMatch(/82\s690 ₽/);
  expect(article.getByRole('link', { name: /Открыть запрос КП/ })).toBeTruthy();
  expect(specs.getByRole('button', { name: 'Свернуть', expanded: true })).toBe(more);
});

it('показывает три основных параметра шкафа и независимо раскрывает таблицу и описание', async () => {
  await renderApp('/showroom/catalog/shkafy-metallicheskie-arkhivnye/shkaf-arkhivnyy-nobilis-nst-1991/');
  const specs = within(await screen.findByRole('region', { name: 'Характеристики' }));
  const labels = () => specs.getAllByRole('rowheader').map(th => th.textContent);
  const primary = ['Размеры ВхШхГ, мм', 'Количество полок', 'Максимально допустимая нагрузка на полку, кг'];
  expect(labels()).toEqual(primary);
  const toggle = specs.getByRole('button', { name: 'Подробнее', expanded: false });
  fireEvent.click(toggle);
  expect(labels()).toHaveLength(9);
  expect(labels().slice(0, 3)).toEqual(primary);
  expect(specs.getByText('Гарантия')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Показать полностью', expanded: false }));
  fireEvent.click(specs.getByRole('button', { name: 'Свернуть', expanded: true }));
  expect(labels()).toEqual(primary);
  expect(screen.getByRole('button', { name: 'Свернуть описание', expanded: true })).toBeTruthy();
});

it('выносит общую нагрузку верстака в первые строки, сохраняя остальные данные', async () => {
  await renderApp('/showroom/catalog/verstaki-metallicheskie-serii-vl-do-1500-kg/verstak-vl-200-05-s-ekranom-vl-200-e4/');
  const specs = within(await screen.findByRole('region', { name: 'Характеристики' }));
  expect(specs.getByText('Максимальная нагрузка, кг')).toBeTruthy();
  expect(specs.queryByText('Ширина верстака, мм')).toBeNull();
  fireEvent.click(specs.getByRole('button', { name: 'Подробнее' }));
  expect(specs.getByText('Ширина верстака, мм')).toBeTruthy();
});

it('оставляет короткую таблицу открытой без кнопки «Подробнее»', async () => {
  await renderApp('/showroom/catalog/muzeynoe-oborudovanie/muzeynaya-vitrina-mvp-12/');
  const specs = within(await screen.findByRole('region', { name: 'Характеристики' }));
  expect(specs.getAllByRole('rowheader')).toHaveLength(2);
  expect(specs.queryByRole('button')).toBeNull();
});

it('показывает полный перечень материалов даже при трёх строках в таблице', async () => {
  await renderApp('/showroom/catalog/metallicheskie-skameyki/skameyka-stalnaya-atium/');
  const specs = within(await screen.findByRole('region', { name: 'Характеристики' }));
  expect(specs.getAllByRole('rowheader')).toHaveLength(3);
  const material = specs.getByRole('rowheader', { name: 'Материалы' }).nextElementSibling;
  const preview = material.textContent;
  fireEvent.click(specs.getByRole('button', { name: 'Подробнее' }));
  expect(material.textContent.length).toBeGreaterThan(preview.length);
  fireEvent.click(specs.getByRole('button', { name: 'Свернуть' }));
  expect(material.textContent).toBe(preview);
});
