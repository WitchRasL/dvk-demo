import { Link } from 'react-router';
import { isShowroomPreview } from '../demo/demo.js';

export const siteTermsPath = '/company/informatsiya-o-sayte/';
const messages = {
  footer: 'Справочная информация об оборудовании на сайте «ДВК Стиль» не является публичной офертой. Цены, характеристики и комплектацию уточняйте у менеджера.',
  catalog: 'Сведения об оборудовании на заказ носят справочный характер и не являются публичной офертой. Внешний вид, размеры, комплектацию и окончательную цену согласуем с вами при подготовке предложения.',
  form: 'Заявка не обязывает к покупке. Менеджер уточнит цену и сроки.',
  promotion: 'Описание акции носит справочный характер и не является публичной офертой. Срок действия и условия для выбранного оборудования уточняйте у менеджера.',
};

export function OfferNotice({ kind }) {
  if (!isShowroomPreview()) return null;
  return <p className={'sr-offer-note sr-offer-note--' + kind}>{messages[kind]}
    {kind !== 'form' && kind !== 'footer' && <> <Link to={'/showroom' + siteTermsPath}>Информация о сайте</Link></>}
  </p>;
}
