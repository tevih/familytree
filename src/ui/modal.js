// Modal helper: mounts a scrim + card into the overlay and returns a close fn.
import { el } from './dom.js';

export function openModal(overlayRoot, cardChildren, { onClose } = {}) {
  const card = el('div', { class: 'modal' }, cardChildren);
  const scrim = el(
    'div',
    {
      class: 'modal-scrim',
      onclick: (e) => {
        if (e.target === scrim) close();
      },
    },
    [card]
  );
  overlayRoot.appendChild(scrim);
  function close() {
    scrim.remove();
    onClose && onClose();
  }
  return { close, card, scrim };
}
