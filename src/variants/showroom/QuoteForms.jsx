import { useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Quiz } from '../../core/request/Quiz.jsx';
import { NO_SERVICES, quoteCustomer } from '../../core/request/quote-options.js';
import { useStore } from '../../core/kp/persisted-store.js';
import { consultantPortrait, QuickRequestForm } from './QuickRequest.jsx';

export function QuoteForms() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('form') === 'detailed' ? 'detailed' : 'quick';
  const group = useId();
  const customerType = useStore(quoteCustomer);
  // Общий выбор для двух способов отправки только на время текущей заявки.
  const [services, setServices] = useState(NO_SERVICES);
  const clearServices = () => setServices(NO_SERVICES);
  function choose(value) {
    const next = new URLSearchParams(params);
    if (value === 'detailed') next.set('form', value);
    else next.delete('form');
    setParams(next, { replace: true, preventScrollReset: true });
  }
  return (
    <>
      <div className="sr-quote-options">
        <fieldset><legend>Услуги</legend>
          {[['assembly', 'Сборка'], ['delivery', 'Доставка']].map(([key, label]) => (
            <label key={key}><input type="checkbox" autoComplete="off" checked={services[key]}
              onChange={event => setServices({ ...services, [key]: event.target.checked })} />{label}</label>
          ))}
        </fieldset>
        <fieldset><legend>Заказчик</legend>
          {[['individual', 'Физлицо'], ['company', 'Юрлицо']].map(([value, label]) => (
            <label key={value}><input type="radio" name={group + '-customer'} value={value}
              checked={customerType === value} onChange={() => quoteCustomer.dispatch(value)} />{label}</label>
          ))}
        </fieldset>
      </div>
      <fieldset className="sr-quote-modes">
        <legend className="sr-only">Способ оформления заявки</legend>
        {[['quick', 'Быстрая заявка'], ['detailed', 'Подробный подбор']].map(([value, label]) => (
          <label key={value}>
            <input type="radio" name={group} value={value} checked={mode === value} onChange={() => choose(value)} />
            {label}
          </label>
        ))}
      </fieldset>
      <div hidden={mode !== 'quick'}>
        <QuickRequestForm quoteServices={services} active={mode === 'quick'} onCompletedChange={clearServices} />
      </div>
      {mode === 'detailed' && (
        <div className="sr-detailed">
          <Quiz quoteServices={services} onSubmitted={clearServices} contactPortrait={consultantPortrait} privacyUrl="/showroom/company/konfid.php" />
        </div>
      )}
    </>
  );
}
