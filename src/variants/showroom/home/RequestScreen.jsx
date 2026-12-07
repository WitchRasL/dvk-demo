// Заявки и контакты офисов на главной.
// В документе порядок «заголовок → квиз → площадки»: на телефоне квиз не прячется под контактами;
// на широком экране площадки встают в левую колонку под заголовок (сетка в home.css).
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { getCompany, getRepresentativeOffices } from '../../../core/catalog/index.js';
import { CITIES, useCity } from '../../../core/city/index.js';
import { DEMO_REQUEST_ID, isHomeOnlyDemo, isShowroomPreview } from '../../../core/demo/demo.js';
import { useKp } from '../../../core/kp/index.js';
import { KpList } from '../../../core/request/KpList.jsx';
import { Quiz } from '../../../core/request/Quiz.jsx';
import { CallbackPhone, consultantPortrait, Messengers, PRIVACY_URL, QuickRequestForm, useCallbackForm } from '../QuickRequest.jsx';
import { SectionHeading } from '../ui.jsx';
import { catalogUrl } from '../navigation.jsx';

export function RequestScreen() {
  const company = getCompany();
  const { city } = useCity();
  const { count } = useKp();
  const openForm = useCallbackForm();
  const cities = [city, ...CITIES.filter((other) => other !== city)].filter((cityId) => company.cities?.[cityId]);
  const places = cities.flatMap(id => id === 'spb' && isShowroomPreview()
    ? [company.cities[id], ...getRepresentativeOffices()]
    : [company.cities[id]]);
  return (
    <section className="sr-screen sr-request" aria-labelledby="sr-request-title">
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
            lead="Оставьте контакт — менеджер обсудит с вами задачу. Если уже знаете, что нужно, заполните подробный подбор."
          />
        </div>
        <div className="sr-request__form">
          <div id={DEMO_REQUEST_ID} tabIndex={-1} aria-label="Быстрая заявка" role="region">
            <QuickRequestForm inline />
          </div>
          {count > 0 && <div id="sr-kp-review" className="v2-kp-review" tabIndex={-1}>
            <KpList linkToSource={isHomeOnlyDemo()} />
            <button type="button" className="sr-btn sr-btn--primary sr-btn--md" aria-haspopup="dialog"
              onClick={event => openForm('callback', event.currentTarget)}>Запросить КП по подборке</button>
          </div>}
          <div className="sr-detailed">
            <h3 id="sr-detailed-title">Подробный подбор</h3>
            <Quiz contactPortrait={consultantPortrait} labelledBy="sr-detailed-title" privacyUrl={isShowroomPreview() ? '/showroom/company/konfid.php' : PRIVACY_URL} catalogHref={isHomeOnlyDemo() ? catalogUrl : undefined} />
          </div>
        </div>
        <ul id="sr-offices" className="sr-request__places" aria-label="Контакты офисов">
          {places.map(place => {
            const selected = place === company.cities[city];
            return (
              <li key={place.label} data-selected={selected || undefined}>
                <h3>{place.label}</h3>
                <p className="sr-request__row">
                  <MapPin className="size-4" aria-hidden="true" />
                  <span>{place.address}</span>
                </p>
                {place.phones?.slice(0, 2).map((phone) => (
                  <p key={phone} className="sr-request__row">
                    <Phone className="size-4" aria-hidden="true" />
                    <CallbackPhone phone={phone} officeCity={place.label} className="tabular">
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
                <Messengers city={place.label} />
                {place.hours && <p className="sr-request__row sr-request__row--muted">
                  <Clock className="size-4" aria-hidden="true" />
                  <span>Режим работы {place.hours}</span>
                </p>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
