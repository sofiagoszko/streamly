import { MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { ArrowLink } from '../../components/ui/ArrowLink.jsx';
import { ClockIcon } from '../../components/ui/icons.jsx';
import { RUTAS } from '../../app/rutas.js';
import { TarjetaAuth } from './TarjetaAuth.jsx';

const VOLVER_A_INICIAR_SESION = (
  <ArrowLink to={RUTAS.INICIAR_SESION} direction="back">
    Volver a iniciar sesión
  </ArrowLink>
);

export function EnlaceVencido({ descripcion, accion, pie = VOLVER_A_INICIAR_SESION }) {
  return (
    <TarjetaAuth
      role="status"
      icono={ClockIcon}
      titulo="Este enlace venció"
      descripcion={
        <>
          Los enlaces duran {MINUTOS_VENCIMIENTO_ENLACE} minutos y solo se pueden usar una vez.{' '}
          {descripcion}
        </>
      }
      pie={pie}
    >
      {accion}
    </TarjetaAuth>
  );
}
