import { Link } from 'react-router';
import { showroomRouteFor } from '../catalog/showroom.js';
import { isShowroomPreview } from '../demo/demo.js';

export function SourceLink({ sourceUrl, children, ...props }) {
  const local = isShowroomPreview() && showroomRouteFor(sourceUrl);
  return local
    ? <Link to={local} {...props}>{children}</Link>
    : <a href={sourceUrl} target="_blank" rel="noopener noreferrer" {...props}>{children}<span className="sr-only"> (откроется в новой вкладке)</span></a>;
}
