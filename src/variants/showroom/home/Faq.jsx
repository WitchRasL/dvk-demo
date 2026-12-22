import { useState } from 'react';
import { Plus } from 'lucide-react';
import { SectionHeading } from '../ui.jsx';

const questions = [
  ['Что нужно для расчёта стоимости?', 'Расскажите, что хотите оборудовать и в каком городе находится объект. Если есть размеры, план помещения или список товаров, приложите их к подробной заявке. Если деталей пока мало, оставьте контакт в быстрой заявке - менеджер поможет сориентироваться.'],
  ['Когда специалист приедет на замер?', 'Выезжаем на следующий день после обращения. Адрес и удобное время менеджер согласует с вами заранее.'],
  ['На каких условиях дизайн-проект бесплатный?', 'При заключении договора готовим дизайн-проект бесплатно. Обсудим планировку, подберём оборудование и согласуем чертежи.'],
  ['Можно ли заказать оборудование по своим размерам?', 'Да. Для витрины, торгового островка или другого оборудования на заказ можно прислать размеры, эскиз или план помещения. Конструкцию, материалы и сроки обсудим до запуска в производство.'],
  ['Как получить заказ в другом городе?', 'Доставляем оборудование по России своим транспортом или через транспортную компанию. Также возможен самовывоз в Москве и Санкт-Петербурге. Способ и стоимость доставки согласуем при расчёте заказа.'],
  ['Можно ли назначить монтаж после закрытия магазина?', 'Да, работаем днём и ночью. Укажите часы доступа в помещение - согласуем с вами время доставки и монтажа.'],
];

export function Faq({ initial = 0 }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="sr-screen sr-faq" aria-labelledby="sr-faq-title">
      <div className="sr-wrap">
        <SectionHeading id="sr-faq-title" title={<>Частые <em>вопросы</em></>} showMark={false} />
        <div className="sr-faq__list">
          {questions.map(([question, answer], index) => {
            const expanded = open === index;
            const key = 'sr-faq-' + index;
            return (
              <div key={question} className="sr-faq__item">
                <h3>
                  <button type="button" id={key + '-question'} aria-expanded={expanded} aria-controls={key}
                    onClick={() => setOpen(expanded ? null : index)}>
                    {question}<span aria-hidden="true"><Plus size={19} /></span>
                  </button>
                </h3>
                <div id={key} hidden={!expanded} role="region" aria-labelledby={key + '-question'}><p>{answer}</p></div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
