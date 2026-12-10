import { Container } from './Container.jsx';

export function HeroBand({ background, className = '', contentClassName = '', children }) {
  return (
    <div className={`relative isolate ${className}`}>
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        {background}
      </div>
      <Container className={contentClassName}>{children}</Container>
    </div>
  );
}
