import { createPersistedStore } from '../kp/persisted-store.js';

// В старых записях есть и услуги. Из них восстанавливаем только тип заказчика.
const customer = value => ['individual', 'company'].includes(value) ? value : '';
export const quoteCustomer = createPersistedStore({
  key: 'dvk-showroom-quote-options-v1',
  initial: () => '',
  reducer: (_, value) => customer(value),
  serialize: customerType => JSON.stringify({ customerType }),
  deserialize: raw => customer(JSON.parse(raw)?.customerType),
  sync: true,
});

export const NO_SERVICES = Object.freeze({ assembly: false, delivery: false });

export function getQuoteOptions(services = NO_SERVICES) {
  return { ...services, customerType: quoteCustomer.getSnapshot() };
}
