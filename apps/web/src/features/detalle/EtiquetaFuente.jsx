export function EtiquetaFuente({ nombre, children }) {
  return (
    <span className="rounded-md bg-border/70 px-1.5 py-0.5 font-mono text-xs font-semibold text-muted">
      <span className="sr-only">Puntuación en {nombre}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}
