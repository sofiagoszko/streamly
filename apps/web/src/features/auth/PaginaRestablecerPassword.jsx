import { useState } from 'react';
import { passwordResetFormSchema } from '@buscador/shared/schemas';
import { useSession } from '../../contexts/session/SessionContext.js';
import { useZodForm } from '../../hooks/useZodForm.js';
import { useFormSubmit } from '../../hooks/useFormSubmit.js';
import { useLinkToken } from '../../hooks/useLinkToken.js';
import { API_ERROR_CODES } from '../../services/api.service.js';
import { Button } from '../../components/ui/Button.jsx';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { FormError } from '../../components/ui/FormError.jsx';
import { CheckIcon } from '../../components/ui/icons.jsx';
import { RUTAS } from '../../app/rutas.js';
import { CamposPasswordNueva } from './CamposPasswordNueva.jsx';
import { EnlaceVencido } from './EnlaceVencido.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';
import { restablecerPassword } from './auth.api.js';

export function PaginaRestablecerPassword() {
  const tokenEnlace = useLinkToken();
  const [tokenReintento, setTokenReintento] = useState(null);
  const token = tokenReintento ?? tokenEnlace;
  const { reloadSession } = useSession();
  const { values, field, validate } = useZodForm(passwordResetFormSchema, {
    password: '',
    confirmPassword: '',
  });
  const { submitting, error, submit } = useFormSubmit();
  const [actualizada, setActualizada] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const datos = validate(event.currentTarget);
    if (!datos) {
      return;
    }
    const resultado = await submit(() => restablecerPassword({ token, password: datos.password }));
    if (resultado.ok) {
      setActualizada(true);
      reloadSession();
    } else if (resultado.error.details?.token) {
      setTokenReintento(resultado.error.details.token);
    }
  }

  if (!token || error?.code === API_ERROR_CODES.INVALID_LINK) {
    return (
      <EnlaceVencido
        descripcion="Pedí uno nuevo y listo."
        accion={<ButtonLink to={RUTAS.RECUPERAR_PASSWORD}>Pedir un enlace nuevo</ButtonLink>}
      />
    );
  }

  if (actualizada) {
    return (
      <TarjetaAuth
        role="status"
        icono={CheckIcon}
        titulo="Tu contraseña se actualizó"
        descripcion="Ya podés iniciar sesión con tu contraseña nueva. Por seguridad, cerramos la sesión en todos tus dispositivos."
      >
        <ButtonLink to={RUTAS.INICIAR_SESION}>Iniciar sesión</ButtonLink>
      </TarjetaAuth>
    );
  }

  return (
    <TarjetaAuth
      titulo="Elegí tu contraseña nueva"
      descripcion="Usá una que no hayas usado en otro sitio."
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <CamposPasswordNueva
          field={field}
          values={values}
          etiqueta="Contraseña nueva"
          etiquetaConfirmacion="Repetí la contraseña"
        />

        <FormError>{error?.message}</FormError>

        <Button type="submit" loading={submitting} loadingText="Guardando…">
          Guardar contraseña
        </Button>
      </form>
    </TarjetaAuth>
  );
}
