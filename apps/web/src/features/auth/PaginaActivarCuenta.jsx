import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { RUTAS } from '../../app/rutas.js';
import { FormularioPasswordEnlace } from './FormularioPasswordEnlace.jsx';
import { abrirEnlaceActivacion, activarCuenta } from './auth.api.js';

export function PaginaActivarCuenta() {
  return (
    <FormularioPasswordEnlace
      abrir={abrirEnlaceActivacion}
      enviar={activarCuenta}
      titulo="Elegí tu contraseña"
      descripcion="Es el último paso para activar tu cuenta. Usá una que no hayas usado en otro sitio."
      textoBoton="Activar cuenta"
      exito={{
        titulo: 'Tu cuenta está activa',
        descripcion: 'Ya podés iniciar sesión con tu mail y la contraseña que elegiste.',
      }}
      enlaceVencido={{
        descripcion:
          'Si ya activaste tu cuenta, iniciá sesión. Si no, registrate de nuevo para recibir otro enlace.',
        accion: <ButtonLink to={RUTAS.REGISTRO}>Registrarme de nuevo</ButtonLink>,
      }}
    />
  );
}
