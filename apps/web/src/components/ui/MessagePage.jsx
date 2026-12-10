import { Link } from 'react-router';
import { PageHeader } from './PageHeader.jsx';
import { LINK_CLASS_NAME } from './focusRing.js';
import { RUTAS } from '../../app/rutas.js';

export function MessagePage({ titulo, descripcion, children }) {
  return (
    <section className="space-y-3">
      <PageHeader titulo={titulo} descripcion={descripcion} />
      <div className="flex flex-wrap items-center gap-4">
        {children}
        <Link to={RUTAS.BUSQUEDA} className={`${LINK_CLASS_NAME} rounded-sm underline`}>
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
