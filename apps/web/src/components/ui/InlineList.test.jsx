import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InlineList } from './InlineList.jsx';

describe('InlineList', () => {
  it('separa los elementos con un punto medio oculto para lectores de pantalla', () => {
    const { container } = render(
      <InlineList>
        <span>Drama</span>
        {null}
        <span>Argentina</span>
      </InlineList>,
    );

    expect(container.firstChild).toHaveTextContent('Drama·Argentina');
    expect(screen.getByText('·')).toHaveAttribute('aria-hidden', 'true');
  });

  it('no renderiza nada si no hay elementos', () => {
    const { container } = render(<InlineList>{false}</InlineList>);

    expect(container).toBeEmptyDOMElement();
  });
});
