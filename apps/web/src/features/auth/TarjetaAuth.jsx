import { Card } from '../../components/ui/Card.jsx';
import { IconBadge } from '../../components/ui/IconBadge.jsx';
import { PageHeader } from '../../components/ui/PageHeader.jsx';

export function TarjetaAuth({ icono, titulo, descripcion, pie, role, children }) {
  return (
    <Card tone="translucent" padding="xl" elevated role={role}>
      {icono && <IconBadge icon={icono} className="mb-6" />}
      <PageHeader titulo={titulo} descripcion={descripcion} />
      {children && <div className="mt-8">{children}</div>}
      {pie && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-border pt-6 text-sm text-muted">
          {pie}
        </div>
      )}
    </Card>
  );
}
