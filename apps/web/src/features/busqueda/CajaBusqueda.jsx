const FORMAS = {
  cerrada: 'rounded-4xl border-border shadow-sm',
  abierta: 'rounded-3xl border-primary shadow-lg ring-4 ring-primary/15',
};

export function CajaBusqueda({ abierta, children }) {
  return (
    <div
      className={`overflow-hidden border bg-surface transition-[border-radius,border-color,box-shadow] duration-200 ease-out focus-within:border-primary ${FORMAS[abierta ? 'abierta' : 'cerrada']}`}
    >
      {children}
    </div>
  );
}
