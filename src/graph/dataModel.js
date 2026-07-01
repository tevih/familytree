// DataModel: the single source of truth for people + relations. UI panels and
// persistence read/write through this; it emits change events so open panels
// and the 3D scene stay in sync.
import { Emitter } from '../state/emitter.js';

export class DataModel extends Emitter {
  constructor() {
    super();
    this.people = new Map();
    this.rootId = null;
  }

  // Replace the whole model from a {rootId, people:[]} object.
  load(data) {
    this.people.clear();
    for (const p of data.people || []) {
      this.people.set(p.id, normalize(p));
    }
    this.rootId = data.rootId || (data.people && data.people[0] && data.people[0].id);
    this.emit('model:loaded', this);
  }

  get(id) {
    return this.people.get(id);
  }
  all() {
    return [...this.people.values()];
  }
  has(id) {
    return this.people.has(id);
  }

  displayName(idOrPerson) {
    const p = typeof idOrPerson === 'string' ? this.get(idOrPerson) : idOrPerson;
    if (!p) return 'Unknown';
    return [p.name.given, p.name.family].filter(Boolean).join(' ') || 'Unknown';
  }

  lifespan(p) {
    const b = p.born && p.born.year;
    const d = p.died && p.died.year;
    if (b && d) return `${b}–${d}`;
    if (b) return `b. ${b}`;
    return '';
  }

  // Immediate relatives, grouped and de-duplicated, filtered to known people.
  relativesOf(id) {
    const p = this.get(id);
    if (!p) return { parents: [], spouses: [], children: [], all: [] };
    const keep = (arr) => (arr || []).filter((x) => this.has(x));
    const parents = keep(p.relations.parents);
    const spouses = keep(p.relations.spouses);
    const children = keep(p.relations.children);
    const all = [...new Set([...parents, ...spouses, ...children])];
    return { parents, spouses, children, all };
  }

  // ---- mutations (persist via the caller catching 'model:dirty') ----

  addStory(id, story) {
    const p = this.get(id);
    if (!p) return;
    const s = {
      id: story.id || `s-${id}-${p.stories.length + 1}-${stamp()}`,
      title: story.title || 'Untitled',
      body: story.body || '',
      author: story.author || 'you',
      photos: story.photos || [],
    };
    p.stories.push(s);
    this._changed(id);
    return s;
  }

  addPhoto(id, photo) {
    const p = this.get(id);
    if (!p) return;
    p.photos.push({
      url: photo.url || null,
      caption: photo.caption || '',
      year: photo.year || null,
      bw: !!photo.bw,
      source: photo.source || 'local',
    });
    this._changed(id);
  }

  _changed(id) {
    this.emit('person:changed', id);
    this.emit('model:dirty', this);
  }

  toJSON() {
    return { rootId: this.rootId, people: this.all() };
  }
}

function normalize(p) {
  return {
    id: p.id,
    name: { given: '', family: '', maiden: '', ...(p.name || {}) },
    born: p.born || {},
    died: p.died || {},
    photos: p.photos ? p.photos.map((x) => ({ ...x })) : [],
    locations: p.locations ? p.locations.map((x) => ({ ...x })) : [],
    relations: {
      parents: [...((p.relations && p.relations.parents) || [])],
      spouses: [...((p.relations && p.relations.spouses) || [])],
      children: [...((p.relations && p.relations.children) || [])],
    },
    stories: p.stories ? p.stories.map((x) => ({ ...x })) : [],
  };
}

let _seq = 0;
function stamp() {
  return (++_seq).toString(36);
}
