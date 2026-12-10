import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCollapsibleList } from './useCollapsibleList.js';

const ITEMS = ['a', 'b', 'c', 'd', 'e'];

describe('useCollapsibleList', () => {
  it('muestra los primeros y cuenta los ocultos', () => {
    const { result } = renderHook(() => useCollapsibleList(ITEMS, 3));

    expect(result.current.visibleItems).toEqual(['a', 'b', 'c']);
    expect(result.current.hiddenCount).toBe(2);
    expect(result.current.expanded).toBe(false);
  });

  it('muestra todos al expandir y vuelve a recortar al contraer', () => {
    const { result } = renderHook(() => useCollapsibleList(ITEMS, 3));

    act(() => result.current.toggle());
    expect(result.current.visibleItems).toEqual(ITEMS);
    expect(result.current.expanded).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.visibleItems).toEqual(['a', 'b', 'c']);
  });

  it('no oculta nada si la lista no supera el máximo', () => {
    const { result } = renderHook(() => useCollapsibleList(['a'], 3));

    expect(result.current.visibleItems).toEqual(['a']);
    expect(result.current.hiddenCount).toBe(0);
  });
});
