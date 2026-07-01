// Toolbar: brand, search-and-travel, reset view, and JSON import/export.
import { el } from './dom.js';
import { persistence } from '../state/persistence.js';

export class Toolbar {
  constructor(overlayRoot, model, bus) {
    this.model = model;
    this.bus = bus;

    this.searchInput = el('input', {
      class: 'search-input',
      type: 'text',
      placeholder: 'Search a name…',
      oninput: () => this._search(),
      onblur: () => setTimeout(() => this.results.replaceChildren(), 160),
    });
    this.results = el('div', { class: 'search-results' });

    const fileInput = el('input', {
      type: 'file',
      accept: 'application/json',
      style: 'display:none',
      onchange: async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          const data = await persistence.importFile(f);
          bus.emit('model:import', data);
        } catch (err) {
          alert('Could not read that file as a family tree JSON.');
        }
        e.target.value = '';
      },
    });

    this.root = el('div', { class: 'toolbar' }, [
      el('div', { class: 'brand' }, [
        el('span', { class: 'star' }, '✦'),
        'MyHeritage',
      ]),
      el('div', { class: 'spacer' }),
      el('div', { class: 'search' }, [this.searchInput, this.results]),
      el('button', { class: 'btn', onclick: () => bus.emit('view:align'), title: 'See the whole family tree in one organized view' }, '⤢ Whole tree'),
      el('button', { class: 'btn', onclick: () => bus.emit('view:reset') }, '⟲ Reset'),
      el('button', { class: 'btn', onclick: () => persistence.exportFile(model) }, '↧ Export'),
      el('button', { class: 'btn', onclick: () => fileInput.click() }, '↥ Import'),
      fileInput,
    ]);
    overlayRoot.appendChild(this.root);
  }

  _search() {
    const q = this.searchInput.value.trim().toLowerCase();
    if (!q) return this.results.replaceChildren();
    const matches = this.model
      .all()
      .filter((p) => this.model.displayName(p).toLowerCase().includes(q))
      .slice(0, 6);
    this.results.replaceChildren(
      ...matches.map((p) =>
        el(
          'div',
          {
            onmousedown: () => {
              this.bus.emit('node:select', p.id);
              this.searchInput.value = '';
              this.results.replaceChildren();
            },
          },
          `${this.model.displayName(p)}  ·  ${this.model.lifespan(p)}`
        )
      )
    );
  }
}
