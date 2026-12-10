import { Button } from '../components/ui/Button.jsx';
import { MessagePage } from '../components/ui/MessagePage.jsx';

export function ErrorPage() {
  return (
    <MessagePage
      titulo="Algo salió mal"
      descripcion="No pudimos mostrar esta página. Recargala para intentar de nuevo."
    >
      <Button size="compact" fullWidth={false} onClick={() => globalThis.location.reload()}>
        Recargar la página
      </Button>
    </MessagePage>
  );
}
