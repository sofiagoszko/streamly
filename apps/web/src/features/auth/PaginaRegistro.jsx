import { useState } from 'react';
import { MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { signUpFormSchema } from '@buscador/shared/schemas';
import { useZodForm } from '../../hooks/useZodForm.js';
import { useFormSubmit } from '../../hooks/useFormSubmit.js';
import { ArrowLink } from '../../components/ui/ArrowLink.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { ButtonLink } from '../../components/ui/ButtonLink.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { FormError } from '../../components/ui/FormError.jsx';
import { RUTAS } from '../../app/rutas.js';
import { ListaBeneficios } from './ListaBeneficios.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';
import { TarjetaMailEnviado } from './TarjetaMailEnviado.jsx';
import { registrar } from './auth.api.js';

/** E4HU2: registro con mail. La contraseña se elige al abrir el enlace de activación del mail. */
export function PaginaRegistro() {
  const { field, validate } = useZodForm(signUpFormSchema, { email: '' });
  const { submitting, error, submit } = useFormSubmit();
  const [emailRegistrado, setEmailRegistrado] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const datos = validate(event.currentTarget);
    if (!datos) {
      return;
    }
    const { ok } = await submit(() => registrar({ email: datos.email }));
    if (ok) {
      setEmailRegistrado(datos.email);
    }
  }

  if (emailRegistrado) {
    return (
      <TarjetaMailEnviado
        descripcion={
          <>
            Te enviamos un mail a <strong className="text-foreground">{emailRegistrado}</strong> con
            los pasos para seguir. Si es una cuenta nueva, abrí el enlace para elegir tu contraseña.
            El enlace vence a los {MINUTOS_VENCIMIENTO_ENLACE} minutos.
          </>
        }
      >
        <ButtonLink to={RUTAS.INICIAR_SESION}>Ir a iniciar sesión</ButtonLink>
      </TarjetaMailEnviado>
    );
  }

  return (
    <>
      <TarjetaAuth
        titulo="Creá tu cuenta"
        descripcion="Gratis y en menos de un minuto."
        pie={
          <>
            <span>¿Ya tenés cuenta?</span>
            <ArrowLink to={RUTAS.INICIAR_SESION}>Iniciá sesión</ArrowLink>
          </>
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

          <Button type="submit" loading={submitting} loadingText="Creando cuenta…">
            Crear cuenta
          </Button>
        </form>
      </TarjetaAuth>
      <ListaBeneficios />
    </>
  );
}
