import { useState } from 'react';

export function MailDraft({ draft }) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.text);
      setMessage('Текст скопирован');
    } catch { setMessage('Выделите и скопируйте текст письма ниже.'); }
  }
  return <div className="request-mail">
    <p>{draft.href ? 'Откройте письмо и нажмите «Отправить» в вашей почте.' : 'Скопируйте полную заявку и отправьте её по адресу ниже.'}</p>
    <p><strong>{draft.to}</strong></p>
    {draft.attachment && <p>Перед отправкой прикрепите файл «{draft.attachment}» к письму.</p>}
    <div className="request-mail-actions">
      {draft.href && <a href={draft.href}>Открыть письмо</a>}
      <button type="button" onClick={copy}>Скопировать заявку</button>
    </div>
    {message && <p role="status">{message}</p>}
    <details open={!draft.href || message.startsWith('Выделите')}><summary>Текст письма</summary>
      <textarea aria-label="Текст заявки" rows={6} readOnly onFocus={event => event.target.select()} value={draft.text} />
    </details>
  </div>;
}
