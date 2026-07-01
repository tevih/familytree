// Overlay: owns the HTML UI layer (toolbar, detail panel, tooltip, hint) and
// hides the boot splash once the scene is live.
import { el } from './dom.js';
import { Toolbar } from './Toolbar.js';
import { DetailPanel } from './DetailPanel.js';
import { Tooltip } from './Tooltip.js';

export class Overlay {
  constructor(model, bus) {
    this.root = document.getElementById('overlay');
    this.toolbar = new Toolbar(this.root, model, bus);
    this.detail = new DetailPanel(this.root, model, bus);
    this.tooltip = new Tooltip(this.root, model);
    this.root.appendChild(
      el('div', { class: 'hint' }, 'Drag to look · scroll to zoom · click a face to travel')
    );
  }

  hideBoot() {
    const boot = document.getElementById('boot');
    if (boot) {
      boot.classList.add('hide');
      setTimeout(() => boot.remove(), 1100);
    }
  }
}
