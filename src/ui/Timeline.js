// Timeline: weaves a person's own life events together with "what happened in
// the world at that time" across their lifespan.
import { el } from './dom.js';
import { eventsInRange } from '../data/worldEvents.js';

export function buildTimeline(person) {
  const rows = [];

  // Personal events.
  if (person.born && person.born.year) {
    rows.push({ year: person.born.year, world: false, text: `Born in ${person.born.place || 'unknown'}` });
  }
  (person.locations || []).forEach((loc) => {
    if (loc.year && loc.place && !(person.born && loc.year === person.born.year)) {
      rows.push({ year: loc.year, world: false, text: `Living in ${loc.place}` });
    }
  });
  (person.stories || []).forEach((s) => {
    // Stories without an explicit year attach loosely to birth+20 for placement.
  });
  if (person.died && person.died.year) {
    rows.push({ year: person.died.year, world: false, text: `Died in ${person.died.place || 'unknown'}` });
  }

  // World events across the lifespan (or a 40-year window if still living).
  const from = (person.born && person.born.year) || 1900;
  const to = (person.died && person.died.year) || from + 45;
  for (const { year, events } of eventsInRange(from, to)) {
    rows.push({ year, world: true, text: events[0] });
  }

  rows.sort((a, b) => a.year - b.year || (a.world ? 1 : -1));

  const wrap = el('div', { class: 'timeline' });
  for (const r of rows) {
    wrap.appendChild(
      el('div', { class: r.world ? 'tl-row world' : 'tl-row' }, [
        el('span', { class: 'tl-year' }, String(r.year)),
        el('span', { class: 'tl-text', text: r.text }),
      ])
    );
  }
  return wrap;
}
