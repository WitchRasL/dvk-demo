import { createPersistedStore } from '../kp/persisted-store.js';

const initial = () => ({ assembly: false, delivery: false, customerType: '' });
function readOptions(value) {
  return {
    assembly: value?.assembly === true,
    delivery: value?.delivery === true,
    customerType: ['individual', 'company'].includes(value?.customerType) ? value.customerType : '',
  };
}
export const quoteOptions = createPersistedStore({
  key: 'dvk-showroom-quote-options-v1',
  initial,
  reducer: (state, change) => readOptions({ ...state, ...change }),
  serialize: JSON.stringify,
  deserialize: raw => readOptions(JSON.parse(raw)),
  sync: true,
});
