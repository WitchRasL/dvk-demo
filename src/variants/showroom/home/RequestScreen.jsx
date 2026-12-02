// «Заявка» — рабочий квиз подбора прямо на главной и контакты обеих площадок.
// В документе порядок «заголовок → квиз → площадки»: на телефоне квиз не прячется под контактами;
// на широком экране площадки встают в левую колонку под заголовок (сетка в home.css).
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { getCompany } from '../../../core/catalog/index.js';
import { CITIES, useCity } from '../../../core/city/index.js';
import { DEMO_REQUEST_ID, isHomeOnlyDemo } from '../../../core/demo/demo.js';
import { useKp } from '../../../core/kp/index.js';
import { KpList } from '../../../core/request/KpList.jsx';
import { Quiz } from '../../../core/request/Quiz.jsx';
import { CallbackPhone, Messengers, PRIVACY_URL, QuickRequestForm, useCallbackForm } from '../QuickRequest.jsx';
import { SectionHeading } from '../ui.jsx';
import { catalogUrl } from '../navigation.jsx';

export function RequestScreen() {
  const company = getCompany();
  const { city } = useCity();
  const { count } = useKp();
  const openForm = useCallbackForm();
  const cities = [city, ...CITIES.filter((other) => other !== city)].filter((cityId) => company.cities?.[cityId]);
  return (
    <section id={DEMO_REQUEST_ID} className="sr-screen sr-request" aria-labelledby="sr-request-title">
      <span className="sr-request__light" aria-hidden="true" />
      <div className="sr-wrap sr-request__layout">
        <div className="sr-request__intro">
          <SectionHeading
            id="sr-request-title"
            title={
              <>
                Бесплатный подбор <em>оборудования</em>
              </>
            }
            lead="Расскажите о вашем объекте в четырёх коротких шагах. Подберём оборудование и подготовим предложение."
          />
        </div>
        <div className="sr-request__form">
          {count > 0 && <div id="sr-kp-review" className="v2-kp-review" tabIndex={-1}>
            <KpList linkToSource={isHomeOnlyDemo()} />
            <button type="button" className="sr-btn sr-btn--primary sr-btn--md" aria-haspopup="dialog"
              onClick={event => openForm('callback', event.currentTarget)}>Запросить КП по подборке</button>
          </div>}
          <Quiz labelledBy="sr-request-title" privacyUrl={PRIVACY_URL} phoneLink={CallbackPhone} catalogHref={isHomeOnlyDemo() ? catalogUrl : undefined} />
          <QuickRequestForm inline />
        </div>
        <ul id="sr-offices" className="sr-request__places" aria-label="Контакты офисов">
          {cities.map((cityId) => {
            const place = company.cities[cityId];
            return (
              <li key={cityId} data-selected={cityId === city || undefined}>
                <h3>{place.label}</h3>
                <p className="sr-request__row">
                  <MapPin className="size-4" aria-hidden="true" />
                  <span>{place.address}</span>
                </p>
                {place.phones?.slice(0, 2).map((phone) => (
                  <p key={phone} className="sr-request__row">
                    <Phone className="size-4" aria-hidden="true" />
                    <CallbackPhone phone={phone} className="tabular">
                      {phone}
                    </CallbackPhone>
                  </p>
                ))}
                {place.emails?.[0] ? (
                  <p className="sr-request__row">
                    <Mail className="size-4" aria-hidden="true" />
                    <a href={`mailto:${place.emails[0]}`}>{place.emails[0]}</a>
                  </p>
                ) : null}
                {cityId === city && <Messengers />}
                <p className="sr-request__row sr-request__row--muted">
                  <Clock className="size-4" aria-hidden="true" />
                  <span>Режим работы {place.hours ?? '08:30–17:00'}</span>
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
