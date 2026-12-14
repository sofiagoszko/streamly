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
import { CamposPasswordNueva } from './CamposPasswordNueva.jsx';
import { ListaBeneficios } from './ListaBeneficios.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';
import { TarjetaMailEnviado } from './TarjetaMailEnviado.jsx';
import { registrar } from './auth.api.js';

/** E4HU2: registro con mail y contraseña. La cuenta queda inactiva hasta abrir el enlace del mail. */
export function PaginaRegistro() {
  const { values, field, validate } = useZodForm(signUpFormSchema, {
    email: '',
    password: '',
    confirmPassword: '',
  });
  const { submitting, error, submit } = useFormSubmit();
  const [emailRegistrado, setEmailRegistrado] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const datos = validate(event.currentTarget);
    if (!datos) {
      return;
    }
    const { ok } = await submit(() => registrar({ email: datos.email, password: datos.password }));
    if (ok) {
      setEmailRegistrado(datos.email);
    }
  }

  if (emailRegistrado) {
    return (
      <TarjetaMailEnviado
        descripcion={
          <>
            Te enviamos un enlace de activación a{' '}
            <strong className="text-foreground">{emailRegistrado}</strong>. Abrilo para activar tu
            cuenta. El enlace vence a los {MINUTOS_VENCIMIENTO_ENLACE} minutos.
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
          <CamposPasswordNueva field={field} values={values} />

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
