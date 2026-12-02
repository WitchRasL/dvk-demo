// Поле остаётся частью обычной HTML-формы, но не попадает в порядок Tab или дерево доступности.
import { trapFieldName } from './submit.js';

export function SpamTrap() {
  const name = trapFieldName();
  return <div className="sr-only" aria-hidden="true">
    <label>Оставьте это поле пустым
      <input name={name} type={name === 'botcheck' ? 'checkbox' : 'text'}
        tabIndex={-1} autoComplete="off" data-1p-ignore="" data-lpignore="true" />
    </label>
  </div>;
}
