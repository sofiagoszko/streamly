import { useState } from 'react';
import { useNavigate } from 'react-router';
import { signUpFormSchema } from '@buscador/shared/schemas';
import { useSession } from '../../contexts/session/SessionContext.js';
import { useZodForm } from '../../hooks/useZodForm.js';
import { ArrowLink } from '../../components/ui/ArrowLink.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { TextField } from '../../components/ui/TextField.jsx';
import { FormError } from '../../components/ui/FormError.jsx';
import { RUTAS } from '../../app/rutas.js';
import { CamposPasswordNueva } from './CamposPasswordNueva.jsx';
import { ListaBeneficios } from './ListaBeneficios.jsx';
import { TarjetaAuth } from './TarjetaAuth.jsx';

/** E4HU2: registro con mail y contraseña. Al terminar deja la sesión iniciada. */
export function PaginaRegistro() {
  const { signUp } = useSession();
  const navigate = useNavigate();
  const { values, field, validate } = useZodForm(signUpFormSchema, {
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const datos = validate(event.currentTarget);
    if (!datos) {
      return;
    }

    setSubmitting(true);
    try {
      await signUp({ email: datos.email, password: datos.password });
      navigate(RUTAS.BUSQUEDA, { replace: true });
    } catch (error) {
      setFormError(error.message);
      setSubmitting(false);
    }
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

          <FormError>{formError}</FormError>

          <Button type="submit" loading={submitting} loadingText="Creando cuenta…">
            Crear cuenta
          </Button>
        </form>
      </TarjetaAuth>
      <ListaBeneficios />
    </>
  );
}
