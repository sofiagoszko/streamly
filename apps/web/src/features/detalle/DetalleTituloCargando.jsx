import { Container } from '../../components/ui/Container.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { GRILLA_HERO_CLASS_NAME, POSTER_HERO_CLASS_NAME } from './detalle.constants.js';

export function DetalleTituloCargando() {
  return (
    <Container className="space-y-6 pt-6 pb-8 md:pt-8">
      <p role="status" aria-live="polite" className="sr-only">
        Cargando detalle del título...
      </p>
      <Skeleton className="h-5 w-40" />
      <div aria-hidden="true" className={GRILLA_HERO_CLASS_NAME}>
        <Skeleton shape="block" className={POSTER_HERO_CLASS_NAME} />
        <div className="space-y-5">
          <Skeleton shape="pill" className="h-6 w-16" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="flex gap-6">
            <Skeleton shape="block" className="h-14 w-20" />
            <Skeleton shape="block" className="h-14 w-20" />
            <Skeleton shape="block" className="h-14 w-20" />
          </div>
        </div>
      </div>
    </Container>
  );
}
