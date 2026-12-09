import { useState } from 'react';
import { MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { passwordRecoverySchema } from '@buscador/shared/schemas';
import { useZodForm } from '../../hooks/useZodForm.js';
import { useFormSubmit } from '../../hooks/useFormSubmit.js';
import { ArrowLink } from '../../components/ui/ArrowLink.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { FormError } from '../../components/ui/FormError.jsx';
import { MailIcon } from '../../components/ui/icons.jsx';
import { RUTAS } from '../../app/rutas.js';
import { TarjetaAuth } from './TarjetaAuth.jsx';
import { solicitarRecuperacion } from './auth.api.js';

export function PaginaRecuperarPassword() {
  const { field, validate } = useZodForm(passwordRecoverySchema, { email: '' });
  const { submitting, error, submit } = useFormSubmit();
  const [enviado, setEnviado] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const datos = validate(event.currentTarget);
    if (!datos) {
      return;
    }
    const { ok } = await submit(() => solicitarRecuperacion(datos.email));
    setEnviado(ok);
  }

  if (enviado) {
    return (
      <TarjetaAuth
        role="status"
        icono={MailIcon}
        titulo="Revisá tu mail"
        descripcion={`Si hay una cuenta con ese mail, te enviamos un enlace para elegir una contraseña nueva. El enlace vence a los ${MINUTOS_VENCIMIENTO_ENLACE} minutos.`}
        pie={
          <>
            <span>¿No te llegó?</span>
            <ArrowLink as="button" onClick={() => setEnviado(false)}>
              Reenviar enlace
            </ArrowLink>
          </>
        }
      >
        <ButtonLink to={RUTAS.INICIAR_SESION}>Volver a iniciar sesión</ButtonLink>
      </TarjetaAuth>
    );
  }

  return (
    <TarjetaAuth
      titulo="Recuperá tu contraseña"
      descripcion="Ingresá tu mail y te enviamos un enlace para elegir una contraseña nueva."
      pie={
        <ArrowLink to={RUTAS.INICIAR_SESION} direction="back">
          Volver a iniciar sesión
        </ArrowLink>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <TextField
          label="Mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="vos@mail.com"
          {...field('email')}
        />

        <FormError>{error?.message}</FormError>

        <Button type="submit" loading={submitting} loadingText="Enviando…">
          Enviar enlace
        </Button>
      </form>
    </TarjetaAuth>
  );
}
