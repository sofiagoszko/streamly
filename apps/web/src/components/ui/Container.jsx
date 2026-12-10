export const CONTAINER_CLASS_NAME = 'mx-auto w-full max-w-6xl px-4';

export function Container({ as: Elemento = 'div', className = '', children, ...props }) {
  return (
    <Elemento className={`${CONTAINER_CLASS_NAME} ${className}`} {...props}>
      {children}
    </Elemento>
  );
}
