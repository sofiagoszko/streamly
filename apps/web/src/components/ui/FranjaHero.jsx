import { Container } from './Container.jsx';

export function FranjaHero({ fondo, className = '', contenidoClassName = '', children }) {
  return (
    <div className={`relative isolate ${className}`}>
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        {fondo}
      </div>
      <Container className={contenidoClassName}>{children}</Container>
    </div>
  );
}
