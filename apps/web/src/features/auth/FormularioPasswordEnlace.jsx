import { useState } from 'react';
import { passwordResetFormSchema } from '@buscador/shared/schemas';
import { useSession } from '../../contexts/session/SessionContext.js';
import { useZodForm } from '../../hooks/useZodForm.js';
import { useFormSubmit } from '../../hooks/useFormSubmit.js';
import { LINK_ACTION_STATUS, useLinkAction } from '../../hooks/useLinkAction.js';
import { API_ERROR_CODES } from '../../services/api.service.js';
import { Button } from '../../components/ui/Button.jsx';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { FormError } from '../../components/ui/FormError.jsx';
import { AlertIcon, CheckIcon, SpinnerIcon } from '../../components/ui/icons.jsx';
import { RUTAS } from '../../app/rutas.js';
import { CamposPasswordNueva } from './CamposPasswordNueva.jsx';
import { EnlaceVencido } from './EnlaceVencido.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';

/**
 * Abre el enlace del mail apenas se carga la página (así un enlace usado se detecta antes de
 * completar nada) y después guarda la contraseña con la sesión que abrió el enlace.
 */
export function FormularioPasswordEnlace({
  abrir,
  enviar,
  titulo,
  descripcion,
  textoBoton,
  exito,
  enlaceVencido,
}) {
  const enlace = useLinkAction(abrir);
  const { reloadSession } = useSession();
  const { values, field, validate } = useZodForm(passwordResetFormSchema, {
    password: '',
    confirmPassword: '',
  });
  const { submitting, error, submit } = useFormSubmit();
  const [listo, setListo] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const datos = validate(event.currentTarget);
    if (!datos) {
      return;
    }
    const { ok } = await submit(() => enviar({ password: datos.password }));
    if (ok) {
      setListo(true);
      reloadSession();
    }
  }

  if (
    enlace.status === LINK_ACTION_STATUS.INVALID_LINK ||
    error?.code === API_ERROR_CODES.INVALID_LINK
  ) {
    return <EnlaceVencido {...enlaceVencido} />;
  }

  if (enlace.status === LINK_ACTION_STATUS.PENDING) {
    return <TarjetaAuth role="status" icono={SpinnerIcon} titulo="Abriendo el enlace…" />;
  }

  if (enlace.status === LINK_ACTION_STATUS.ERROR) {
    return (
      <TarjetaAuth
        role="status"
        icono={AlertIcon}
        titulo="No pudimos abrir el enlace"
        descripcion={enlace.error.message}
      >
        <ButtonLink to={RUTAS.INICIAR_SESION}>Volver a iniciar sesión</ButtonLink>
      </TarjetaAuth>
    );
  }

  if (listo) {
    return (
      <TarjetaAuth role="status" icono={CheckIcon} {...exito}>
        <ButtonLink to={RUTAS.INICIAR_SESION}>Iniciar sesión</ButtonLink>
      </TarjetaAuth>
    );
  }

  return (
    <TarjetaAuth titulo={titulo} descripcion={descripcion}>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <CamposPasswordNueva
          field={field}
          values={values}
          etiqueta="Contraseña nueva"
          etiquetaConfirmacion="Repetí la contraseña"
        />

        <FormError>{error?.message}</FormError>

        <Button type="submit" loading={submitting} loadingText="Guardando…">
          {textoBoton}
        </Button>
      </form>
    </TarjetaAuth>
  );
}
