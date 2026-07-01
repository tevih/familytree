// Tooltip: a lightweight hover card anchored to a node's screen position.
import { el } from './dom.js';

export class Tooltip {
  constructor(overlayRoot, model) {
    this.model = model;
    this.root = el('div', { class: 'tooltip' }, [
      (this.nameEl = el('div', { class: 'tt-name' })),
      (this.subEl = el('div', { class: 'tt-sub' })),
    ]);
    overlayRoot.appendChild(this.root);
    this.id = null;
  }

  show(id) {
    const p = this.model.get(id);
    if (!p) return this.hide();
    this.id = id;
    this.nameEl.textContent = this.model.displayName(p);
    const place = (p.born && p.born.place) || '';
    this.subEl.textContent = [this.model.lifespan(p), place].filter(Boolean).join('  ·  ');
    this.root.classList.add('show');
  }

  hide() {
    this.id = null;
    this.root.classList.remove('show');
  }

  place(x, y) {
    this.root.style.left = x + 'px';
    this.root.style.top = y + 'px';
  }
}
