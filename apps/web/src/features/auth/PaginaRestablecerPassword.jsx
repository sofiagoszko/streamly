import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { RUTAS } from '../../app/rutas.js';
import { FormularioPasswordEnlace } from './FormularioPasswordEnlace.jsx';
import { abrirEnlaceRecuperacion, restablecerPassword } from './auth.api.js';

export function PaginaRestablecerPassword() {
  return (
    <FormularioPasswordEnlace
      abrir={abrirEnlaceRecuperacion}
      enviar={restablecerPassword}
      titulo="Elegí tu contraseña nueva"
      descripcion="Usá una que no hayas usado en otro sitio."
      textoBoton="Guardar contraseña"
      exito={{
        titulo: 'Tu contraseña se actualizó',
        descripcion:
          'Ya podés iniciar sesión con tu contraseña nueva. Por seguridad, cerramos la sesión en todos tus dispositivos.',
      }}
      enlaceVencido={{
        descripcion: 'Pedí uno nuevo y listo.',
        accion: <ButtonLink to={RUTAS.RECUPERAR_PASSWORD}>Pedir un enlace nuevo</ButtonLink>,
      }}
    />
  );
}
