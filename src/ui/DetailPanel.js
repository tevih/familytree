// DetailPanel: the sliding dossier for a selected person — portrait gallery,
// bio, relations (click to travel), a life-and-world timeline, stories, and the
// actions (add story, connect Google Photos, make a scrapbook).
import { el, esc } from './dom.js';
import { portraitDataURL } from '../graph/portrait.js';
import { buildTimeline } from './Timeline.js';
import { openStoryEditor } from './StoryEditor.js';
import { openScrapbook } from './Scrapbook.js';
import { openGooglePhotos } from './GooglePhotosModal.js';

export class DetailPanel {
  constructor(overlayRoot, model, bus) {
    this.model = model;
    this.bus = bus;
    this.overlayRoot = overlayRoot;
    this.currentId = null;

    this.root = el('div', { class: 'panel' });
    overlayRoot.appendChild(this.root);

    // Re-render when the shown person changes underneath us.
    model.on('person:changed', (id) => {
      if (id === this.currentId) this.render(id);
    });
  }

  open(id) {
    this.currentId = id;
    this.render(id);
    this.root.classList.add('open');
  }

  close() {
    this.root.classList.remove('open');
    this.currentId = null;
  }

  _photoThumbs(p) {
    const photos = p.photos && p.photos.length ? p.photos : [{ generated: true, year: p.born && p.born.year }];
    return el(
      'div',
      { class: 'photos' },
      photos.map((ph, i) => {
        const src =
          ph.url ||
          portraitDataURL(180, {
            name: p.name,
            seedStr: `${p.id}-${i}`,
            bw: ph.bw != null ? ph.bw : (p.born && p.born.year && p.born.year < 1955),
          });
        return el('figure', {}, [
          el('img', { src, alt: '' }),
          el('figcaption', {}, `${ph.caption || 'Portrait'}${ph.year ? ' · ' + ph.year : ''}`),
        ]);
      })
    );
  }

  _relations(p) {
    const rel = this.model.relativesOf(p.id);
    const label = { parents: 'parent', spouses: 'spouse', children: 'child' };
    const chips = [];
    for (const kind of ['parents', 'spouses', 'children']) {
      for (const rid of rel[kind]) {
        const r = this.model.get(rid);
        chips.push(
          el(
            'div',
            {
              class: 'chip',
              onclick: () => this.bus.emit('node:select', rid),
            },
            [
              this.model.displayName(r) + '  ',
              el('span', { class: 'chip-rel' }, label[kind]),
            ]
          )
        );
      }
    }
    // Hint that relatives appear in the scene as you travel.
    if (!chips.length) chips.push(el('div', { class: 'chip-rel' }, 'no recorded relatives'));
    return el('div', { class: 'rel-chips' }, chips);
  }

  _stories(p) {
    if (!p.stories || !p.stories.length) {
      return el('p', { class: 'p-place', style: 'font-style:italic;' }, 'No stories yet — add the first.');
    }
    return el(
      'div',
      {},
      p.stories.map((s) =>
        el('div', { class: 'story' }, [
          el('h4', {}, s.title),
          el('p', {}, s.body),
          el('div', { class: 'story-by' }, `— ${s.author || 'family lore'}`),
        ])
      )
    );
  }

  render(id) {
    const p = this.model.get(id);
    if (!p) return;
    const maiden = p.name.maiden
      ? el('div', { class: 'p-maiden' }, `née ${p.name.maiden}`)
      : null;

    const refresh = () => this.render(id);

    const children = [
      el('button', { class: 'btn ghost close', onclick: () => this.bus.emit('panel:close') }, '✕'),
      el('div', { class: 'p-kicker' }, 'Constellation member'),
      el('h1', {}, this.model.displayName(p)),
      maiden,
      el('div', { class: 'p-life' }, this.model.lifespan(p) || '—'),
      p.born && p.born.place ? el('div', { class: 'p-place' }, `Born in ${p.born.place}`) : null,

      this._photoThumbs(p),

      el('div', { class: 'section-title' }, 'Relations'),
      this._relations(p),

      el('div', { class: 'section-title' }, 'A life & its times'),
      buildTimeline(p),

      el('div', { class: 'section-title' }, 'Stories'),
      this._stories(p),

      el('div', { class: 'panel-actions' }, [
        el('button', { class: 'btn primary', onclick: () => openStoryEditor(this.overlayRoot, this.model, id, refresh) }, '✎ Add a story'),
        el('button', { class: 'btn', onclick: () => openGooglePhotos(this.overlayRoot, this.model, id, refresh) }, '⬡ Connect Google Photos'),
        el('button', { class: 'btn', onclick: () => openScrapbook(this.overlayRoot, this.model, id) }, '❖ Make a scrapbook'),
      ]),
    ];
    // Drop conditional nulls so replaceChildren doesn't stringify them.
    this.root.replaceChildren(...children.filter(Boolean));
  }
}
