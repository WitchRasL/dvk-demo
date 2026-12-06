import { Link } from 'react-router';
import { getIndustries } from '../../core/catalog/index.js';
import { catalogRoot, showroomPages, showroomPath, showroomRouteFor } from '../../core/catalog/showroom.js';
import { Directory, PageLinks } from './Directory.jsx';

function Tree({ node }) {
  return <li><Link to={showroomPath(node.path)}>{node.name}</Link>
    {node.children.length > 0 && <ul>{node.children.map(n => <Tree key={n.path} node={n} />)}</ul>}
  </li>;
}

export default function SiteMap() {
  const main = showroomPages.filter(p => !p.parent && !p.alias).map(p => ({ title: p.title, to: showroomRouteFor(p.path) }));
  main.push({ title: 'Контакты', to: '/showroom/contacts' }, { title: 'Корзина запроса КП', to: '/showroom/request' });
  return <Directory title="Все разделы сайта">
    <h2>Каталог</h2>
    <div className="sr-site-tree">{catalogRoot.children.map(d => <section key={d.path}>
      <h3><Link to={showroomPath(d.path)}>{d.name}</Link></h3>
      {d.children.map(s => <details key={s.path}><summary>{s.name}</summary><ul><Tree node={s} /></ul></details>)}
    </section>)}</div>
    <h2>Решения для вашего объекта</h2>
    <PageLinks items={getIndustries().map(i => ({ title: i.name, to: '/showroom/solutions/' + i.slug }))} />
    <h2>Компания и покупателям</h2><PageLinks items={main} />
  </Directory>;
}
