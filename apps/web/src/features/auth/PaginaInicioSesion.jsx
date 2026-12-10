import { useState } from 'react';
import { useNavigate } from 'react-router';
import { signInSchema } from '@buscador/shared/schemas';
import { useSession } from '../../contexts/session/SessionContext.js';
import { useZodForm } from '../../hooks/useZodForm.js';
import { APP_NAME } from '../../config/app.config.js';
import { ArrowLink } from '../../components/ui/ArrowLink.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { PasswordField } from '../../components/ui/PasswordField.jsx';
import { FormError } from '../../components/ui/FormError.jsx';
import { RUTAS } from '../../app/rutas.js';
import { TarjetaAuth } from './TarjetaAuth.jsx';

/** E4HU2: inicio de sesión con mail y contraseña. */
export function PaginaInicioSesion() {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const { field, validate } = useZodForm(signInSchema, { email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const credenciales = validate(event.currentTarget);
    if (!credenciales) {
      return;
    }

    setSubmitting(true);
    try {
      await signIn(credenciales);
      navigate(RUTAS.BUSQUEDA, { replace: true });
    } catch (error) {
      setFormError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <TarjetaAuth
      titulo="Iniciar sesión"
      descripcion="Accedé a tu cuenta para seguir donde dejaste."
      pie={
        <>
          <span>
            ¿Primera vez en <span className="uppercase">{APP_NAME}</span>?
          </span>
          <ArrowLink to={RUTAS.REGISTRO}>Crear cuenta</ArrowLink>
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
        <div className="space-y-3">
          <PasswordField
            label="Contraseña"
            autoComplete="current-password"
            {...field('password')}
          />
          <div className="flex justify-end">
            <ArrowLink to={RUTAS.RECUPERAR_PASSWORD}>¿Olvidaste tu contraseña?</ArrowLink>
          </div>
        </div>

        <FormError>{formError}</FormError>

        <Button type="submit" loading={submitting} loadingText="Ingresando…">
          Ingresar
        </Button>
      </form>
    </TarjetaAuth>
  );
}
