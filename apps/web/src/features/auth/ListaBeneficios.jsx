import { CheckIcon } from '../../components/ui/icons.jsx';
import { BENEFICIOS_CUENTA } from './auth.constants.js';

export function ListaBeneficios() {
  return (
    <ul
      aria-label="Beneficios de crear una cuenta"
      className="mt-8 flex flex-col gap-3 text-sm text-foreground sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6"
    >
      {BENEFICIOS_CUENTA.map((beneficio) => (
        <li key={beneficio} className="flex items-center gap-2">
          <CheckIcon className="size-4 shrink-0 text-success" />
          {beneficio}
        </li>
      ))}
    </ul>
  );
}
