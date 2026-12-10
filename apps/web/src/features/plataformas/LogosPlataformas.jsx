import { LogoPlataforma } from './LogoPlataforma.jsx';

export function LogosPlataformas({ plataformas, max, className = '' }) {
  if (plataformas.length === 0) {
    return null;
  }

  const visibles = plataformas.slice(0, max);
  const ocultas = plataformas.length - visibles.length;

  return (
    <div className={`flex items-center ${className}`}>
      {visibles.map((plataforma) => (
        <span key={plataforma.id} title={plataforma.nombre} className="inline-flex">
          <LogoPlataforma plataforma={plataforma} size="small" />
        </span>
      ))}
      {ocultas > 0 && <span className="font-mono text-xs font-medium text-muted">+{ocultas}</span>}
    </div>
  );
}
