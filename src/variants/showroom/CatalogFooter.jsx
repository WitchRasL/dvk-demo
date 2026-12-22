import { ArrowLeft, ArrowUpRight, BadgeCheck, Check, ChevronDown, DraftingCompass, Factory, Phone, Timer, Truck, Wrench } from 'lucide-react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router';
import { getCompany, getRepresentativeOffices } from '../../core/catalog/index.js';
import { productScope, showroomPath, showroomRouteFor } from '../../core/catalog/showroom.js';
import { useCity } from '../../core/city/index.js';
import guides from '../../data/showroom-guides.json';
import productLinks from '../../data/showroom-product-links.json';
import { EditorialBody } from './EditorialBody.jsx';
import { CallbackPhone } from './QuickRequest.jsx';
import { Button } from './ui.jsx';
import './directory.css';
import './catalog-footer.css';

const benefits = [
  [DraftingCompass, 'Индивидуальный проект', 'Дизайнеры и конструкторы подберут решение под размеры вашего помещения или площадки.'],
  [Factory, 'Своё производство', 'Ведём заказ от чертежа до выпуска готового изделия.'],
  [Truck, 'Доставка и сборка', 'Доставляем и собираем оборудование во всех регионах России.'],
  [Timer, 'Сроки под ваш проект', 'Берёмся за сложные заказы с ограниченными сроками.'],
  [BadgeCheck, 'Подбор по бюджету', 'Сравним материалы и комплектации, чтобы сохранить качество и уложиться в смету.'],
  [Wrench, 'Гарантия и сервис', 'Выполняем гарантийный ремонт и техническое обслуживание.'],
];

function Benefits() {
  return <section className="sr-benefits" aria-labelledby="sr-benefits-title">
    <h2 id="sr-benefits-title">Почему выбирают нас</h2>
    <ul>{benefits.map(([Icon, title, text]) => <li key={title}>
      <Icon aria-hidden="true" size={30} strokeWidth={1.5} />
      <div><h3>{title}</h3><p>{text}</p></div>
    </li>)}</ul>
  </section>;
}

const serviceAreas = {
  'Санкт-Петербург': 'Мурманск, Архангельск, Вологда',
  'Москва': 'Брянск, Воронеж, Екатеринбург, Иваново, Ижевск, Казань, Липецк, Нижний Новгород, Пенза, Пермь, Рязань, Самара, Тверь, Тольятти, Тула, Тюмень, Уфа, Челябинск',
  'Южно-Сахалинск': 'Барнаул, Благовещенск, Владивосток, Кемерово, Красноярск, Новокузнецк, Новосибирск, Омск, Томск, Уссурийск',
  'Краснодар': 'Астрахань, Волгоград, Махачкала, Набережные Челны, Оренбург, Ростов-на-Дону, Саратов, Ульяновск',
};

function Regions() {
  const { cities } = getCompany();
  const offices = [cities.spb, cities.msk, ...getRepresentativeOffices()];
  return <section className="sr-catalog-regions" aria-labelledby="sr-regions-title">
    <div><h2 id="sr-regions-title">Куда позвонить из вашего города</h2>
      <Link to="/showroom/contacts">Все контакты <ArrowUpRight size={17} aria-hidden="true" /></Link>
    </div>
    <ul>{offices.map(({ label, phones, emails }) => <li key={label}>
      <h3>{label}</h3>
      <div>
        <CallbackPhone phone={phones[0]} officeCity={label}>
          <Phone size={16} aria-hidden="true" />{phones[0]}
        </CallbackPhone>
        <a href={'mailto:' + emails[0]}>{emails[0]}</a>
      </div>
      <p>{serviceAreas[label]}</p>
    </li>)}</ul>
  </section>;
}

export function CatalogFooter({ scope }) {
  const guide = guides[scope.code];
  return <div className="sr-catalog-foot">
    <Benefits />
    {guide && <section className="sr-catalog-guide" aria-labelledby="sr-guide-title">
      <h2 id="sr-guide-title">{guide.heading}</h2>
      <details>
        <summary>
          <span className="sr-guide-preview" aria-hidden="true">{guide.preview}</span>
          <span className="sr-guide-toggle">
            <span>Подробнее</span><span>Свернуть статью</span>
            <ChevronDown size={18} aria-hidden="true" />
          </span>
        </summary>
        <EditorialBody nodes={guide.nodes} />
      </details>
    </section>}
    <Regions />
  </div>;
}

// Insert the original anchors into the edited copy without replacing it with legacy HTML.
export function linkedParagraphs(lines, id) {
  const pending = productLinks[id]?.slice();
  return lines.map((line, i) => {
    const parts = [];
    let pos = 0;
    while (pending?.length) {
      const [word, href] = pending[0];
      const index = line.toLowerCase().indexOf(word.toLowerCase(), pos);
      if (index < 0) break;
      pending.shift();
      const text = line.slice(index, index + word.length);
      const to = showroomRouteFor(href);
      parts.push(line.slice(pos, index), to ? <Link key={index} to={to}>{text}</Link> : <a key={index} href={href}>{text}</a>);
      pos = index + word.length;
    }
    return <p key={i}>{parts}{line.slice(pos)}</p>;
  });
}

const facts = [
  'Работаем с 1999 года',
  'Своё производство',
  'Четыре представительства в России',
  'Заявки на сайте принимаем круглосуточно',
  'Состоим в Торгово-промышленной палате',
];

export function ProductFooter({ product }) {
  const { key } = useLocation();
  // При повторном показе карточки проверяем номер записи именно в истории
  // маршрутизатора. В новой вкладке или при прямом входе раздел служит запасным путём.
  const entry = window.history.state;
  const hasPreviousPage = useNavigationType() === 'PUSH' || (entry?.key === key && entry.idx > 0);
  const navigate = useNavigate();
  const { contacts } = useCity();
  const invite = 'mailto:' + contacts.emails[0] + '?subject=' + encodeURIComponent('Приглашение в тендер - ' + product.name);
  const back = <><ArrowLeft size={19} aria-hidden="true" />Вернуться обратно</>;
  return <div className="sr-catalog-foot">
    <Benefits />
    <section className="sr-catalog-facts" aria-label="Компания и условия заказа">
      <ul>{facts.map(text => <li key={text}><Check size={17} aria-hidden="true" />{text}</li>)}</ul>
      <div>
        <h2>Участвуем в тендерах</h2>
        <p>Подготовим техническое задание для торгов или аукциона в течение дня.</p>
        <div>
          <Button size="sm" to="/showroom/services/goszakazy-tendery/podgotovka-tekhzadaniya/">Запросить ТЗ <ArrowUpRight aria-hidden="true" size={16} /></Button>
          <Button size="sm" variant="secondary" href={invite}>Пригласить в тендер</Button>
        </div>
      </div>
    </section>
    {product.price > 0 && <p className="sr-catalog-price-note">Цена на сайте указана для Санкт-Петербурга и может отличаться от цены в розничных магазинах.</p>}
    {hasPreviousPage
      ? <button className="sr-catalog-back" type="button" onClick={() => navigate(-1)}>{back}</button>
      : <Link replace className="sr-catalog-back" to={showroomPath(productScope(product).path)}>{back}</Link>}
  </div>;
}
