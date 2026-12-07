import { useId } from 'react';
import { useSearchParams } from 'react-router';
import { Quiz } from '../../core/request/Quiz.jsx';
import { consultantPortrait, QuickRequestForm } from './QuickRequest.jsx';

export function QuoteForms() {
  const [params, setParams] = useSearchParams();
  const mode = params.get('form') === 'detailed' ? 'detailed' : 'quick';
  const group = useId();
  function choose(value) {
    const next = new URLSearchParams(params);
    if (value === 'detailed') next.set('form', value);
    else next.delete('form');
    setParams(next, { replace: true, preventScrollReset: true });
  }
  return (
    <>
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
        <QuickRequestForm quote active={mode === 'quick'} />
      </div>
      {mode === 'detailed' && (
        <div className="sr-detailed">
          <Quiz contactPortrait={consultantPortrait} privacyUrl="/showroom/company/konfid.php" />
        </div>
      )}
    </>
  );
}
