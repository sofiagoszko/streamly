import { useCallback, useState } from 'react';

export function useCollapsibleList(items, maxVisible) {
  const [expanded, setExpanded] = useState(false);
  const toggle = useCallback(() => setExpanded((current) => !current), []);

  return {
    visibleItems: expanded ? items : items.slice(0, maxVisible),
    hiddenCount: Math.max(0, items.length - maxVisible),
    expanded,
    toggle,
  };
}
