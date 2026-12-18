import type { KeyboardEvent } from 'react';
export function trapInstrument(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== 'Tab') return;
  const nodes = Array.from(
    e.currentTarget.querySelectorAll<HTMLElement>(
      'button:not(:disabled),a[href],input,select,summary,[tabindex="0"]',
    ),
  ).filter((n) => n.getClientRects().length);
  if (!nodes.length) return;
  const first = nodes[0],
    last = nodes[nodes.length - 1];
  if (document.activeElement === (e.shiftKey ? first : last)) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  }
}
