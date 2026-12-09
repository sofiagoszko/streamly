import { Outlet } from 'react-router';
import { ArrowLink } from '../../components/ui/ArrowLink.jsx';
import { Attribution } from '../../components/ui/Attribution.jsx';
import { LogoInicio } from '../../components/ui/LogoInicio.jsx';
import { FOCUS_RING_CLASS_NAME } from '../../components/ui/focusRing.js';
import { RUTAS } from '../../app/rutas.js';
import { FondoPosters } from './FondoPosters.jsx';

export function AuthLayout() {
  return (
    <div className="dark relative isolate flex min-h-dvh flex-col overflow-hidden bg-background text-foreground scheme-dark">
      <FondoPosters />

      <header className="flex items-center justify-between gap-4 px-4 py-5 sm:px-8 lg:px-12">
        <LogoInicio className={FOCUS_RING_CLASS_NAME} />
        <ArrowLink to={RUTAS.BUSQUEDA}>Explorar sin cuenta</ArrowLink>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>

      <footer className="mx-auto w-full max-w-3xl px-4 pb-6 text-center">
        <Attribution />
      </footer>
    </div>
  );
}
