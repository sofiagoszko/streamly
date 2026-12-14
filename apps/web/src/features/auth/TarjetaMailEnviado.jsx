import { MailIcon } from '../../components/ui/icons.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';

export function TarjetaMailEnviado({ descripcion, pie, children }) {
  return (
    <TarjetaAuth
      role="status"
      icono={MailIcon}
      titulo="Revisá tu mail"
      descripcion={descripcion}
      pie={pie}
    >
      {children}
    </TarjetaAuth>
  );
}
