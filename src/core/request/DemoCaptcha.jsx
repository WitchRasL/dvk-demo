import { useId, useImperativeHandle, useRef, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';

function challenge(previous) {
  const a = 2 + Math.floor(Math.random() * 7);
  let b = 1 + Math.floor(Math.random() * 8);
  if (previous && a + b === previous.a + previous.b) b = b % 8 + 1;
  return { a, b };
}

// Preview for the static site. Production verifies its own challenge on the Bitrix server.
export function DemoCaptcha({ verification }) {
  const uid = useId();
  const field = useRef(null);
  const [task, setTask] = useState(() => challenge());
  const [error, setError] = useState('');
  function refresh() {
    setTask(challenge);
    field.current.value = '';
    setError('');
    field.current.focus();
  }
  useImperativeHandle(verification, () => ({
    validate() {
      const value = field.current.value.trim();
      if (/^\d+$/.test(value) && Number(value) === task.a + task.b) return true;
      setError(value ? 'Проверьте сумму или обновите пример.' : 'Введите ответ на пример.');
      field.current.focus();
      return false;
    },
  }), [task]);
  return <div className="sr-captcha" role="group" aria-labelledby={uid + '-title'}>
    <span className="sr-captcha__title" id={uid + '-title'}><ShieldCheck size={17} aria-hidden="true" /> Проверка от спама</span>
    <div className="sr-captcha__row">
      <label htmlFor={uid} className="sr-captcha__task"><span className="sr-only">Сколько будет </span>{task.a} + {task.b}<span aria-hidden="true"> =</span></label>
      <input ref={field} id={uid} type="text" inputMode="numeric" autoComplete="off" maxLength={3}
        aria-required="true" aria-invalid={Boolean(error) || undefined} aria-describedby={error ? uid + '-error' : undefined}
        onChange={() => { if (error) setError(''); }} />
      <button type="button" className="sr-captcha__refresh" aria-label="Обновить пример" title="Обновить пример" onClick={refresh}>
        <RefreshCw size={17} aria-hidden="true" />
      </button>
    </div>
    {error && <span role="alert" id={uid + '-error'} className="sr-captcha__error">{error}</span>}
  </div>;
}
