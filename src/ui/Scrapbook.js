// Scrapbook: assembles a warm, printable keepsake for a person and their
// immediate branch — portraits, life-and-world timeline, and stories — into a
// self-contained HTML document previewed in an iframe (Print / Save as PDF).
import { el, esc } from './dom.js';
import { openModal } from './modal.js';
import { portraitDataURL } from '../graph/portrait.js';
import { eventsInRange } from '../data/worldEvents.js';

function portraitFor(model, p) {
  const photo = (p.photos || []).find((ph) => ph.url);
  return photo ? photo.url : portraitDataURL(220, {
    name: p.name,
    seedStr: p.id,
    bw: (p.born && p.born.year && p.born.year < 1955) || false,
  });
}

function personCard(model, p) {
  const life = model.lifespan(p);
  const maiden = p.name.maiden ? ` <em>née ${esc(p.name.maiden)}</em>` : '';
  return `
    <div class="sb-person">
      <img src="${portraitFor(model, p)}" alt="" />
      <div class="sb-pmeta">
        <div class="sb-pname">${esc(model.displayName(p))}${maiden}</div>
        <div class="sb-plife">${esc(life)}${p.born && p.born.place ? ' · ' + esc(p.born.place) : ''}</div>
      </div>
    </div>`;
}

function storiesHTML(people) {
  const items = [];
  for (const p of people) {
    for (const s of p.stories || []) {
      items.push(`
        <div class="sb-story">
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.body)}</p>
          <div class="sb-by">— ${esc(s.author || 'family lore')}, on ${esc(nameOf(p))}</div>
        </div>`);
    }
  }
  return items.length ? items.join('') : '<p class="sb-empty">No stories recorded yet.</p>';
}

function nameOf(p) {
  return [p.name.given, p.name.family].filter(Boolean).join(' ');
}

function timelineHTML(model, person) {
  const rows = [];
  if (person.born && person.born.year)
    rows.push([person.born.year, `Born in ${person.born.place || 'unknown'}`, false]);
  (person.locations || []).forEach((l) => {
    if (l.year && l.place) rows.push([l.year, `Living in ${l.place}`, false]);
  });
  if (person.died && person.died.year)
    rows.push([person.died.year, `Died in ${person.died.place || 'unknown'}`, false]);
  const from = (person.born && person.born.year) || 1900;
  const to = (person.died && person.died.year) || from + 45;
  eventsInRange(from, to).forEach(({ year, events }) => rows.push([year, events[0], true]));
  rows.sort((a, b) => a[0] - b[0]);
  return rows
    .map(
      ([y, t, world]) =>
        `<div class="sb-tl ${world ? 'world' : ''}"><span>${y}</span> ${esc(t)}</div>`
    )
    .join('');
}

export function buildScrapbookHTML(model, personId) {
  const person = model.get(personId);
  const rel = model.relativesOf(personId);
  const branch = [personId, ...rel.all].map((id) => model.get(id)).filter(Boolean);

  return `<!doctype html><html><head><meta charset="utf-8">
  <title>Scrapbook · ${esc(model.displayName(person))}</title>
  <style>
    @page { margin: 18mm; }
    body { font-family: Georgia, 'Times New Roman', serif; color: #2a2118;
      background: #f3ece0; margin: 0; padding: 40px; }
    .sb-wrap { max-width: 760px; margin: 0 auto; }
    .sb-cover { text-align: center; border-bottom: 2px solid #b9a88a; padding-bottom: 22px; margin-bottom: 26px; }
    .sb-cover img { width: 180px; height: 180px; border-radius: 50%; object-fit: cover;
      border: 4px solid #fff; box-shadow: 0 8px 24px rgba(0,0,0,0.25); }
    .sb-title { font-size: 34px; margin: 16px 0 2px; letter-spacing: 0.02em; }
    .sb-sub { color: #6b5d47; font-style: italic; }
    .sb-kicker { letter-spacing: 0.34em; text-transform: uppercase; font-size: 12px; color: #a8895a; }
    h2 { font-size: 20px; border-bottom: 1px solid #cdbfa4; padding-bottom: 6px; margin-top: 34px; }
    .sb-people { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .sb-person { display: flex; gap: 12px; align-items: center; background: #fbf6ec;
      border: 1px solid #e4d8c2; border-radius: 10px; padding: 10px; }
    .sb-person img { width: 62px; height: 62px; border-radius: 50%; object-fit: cover; border: 2px solid #fff; }
    .sb-pname { font-weight: 700; }
    .sb-plife { font-size: 12px; color: #6b5d47; }
    .sb-story { background: #fbf6ec; border-left: 3px solid #c69a4b; border-radius: 6px;
      padding: 12px 16px; margin: 12px 0; }
    .sb-story h3 { margin: 0 0 6px; }
    .sb-story p { margin: 0; line-height: 1.6; }
    .sb-by { margin-top: 8px; font-size: 12px; color: #6b5d47; font-style: italic; }
    .sb-tl { padding: 3px 0; font-size: 14px; }
    .sb-tl span { display: inline-block; width: 54px; color: #a8895a; font-weight: 700; }
    .sb-tl.world { color: #6b5d47; }
    .sb-tl.world span { color: #8a9a6b; }
    .sb-empty { color: #8a7f6b; font-style: italic; }
  </style></head>
  <body><div class="sb-wrap">
    <div class="sb-cover">
      <div class="sb-kicker">A MyHeritage Scrapbook</div>
      <img src="${portraitFor(model, person)}" alt="" />
      <div class="sb-title">${esc(model.displayName(person))}</div>
      <div class="sb-sub">${esc(model.lifespan(person))}${person.born && person.born.place ? ' · ' + esc(person.born.place) : ''}</div>
    </div>
    <h2>The Family</h2>
    <div class="sb-people">${branch.map((p) => personCard(model, p)).join('')}</div>
    <h2>A Life &amp; Its Times</h2>
    ${timelineHTML(model, person)}
    <h2>Stories</h2>
    ${storiesHTML(branch)}
  </div></body></html>`;
}

export function openScrapbook(overlayRoot, model, personId) {
  const html = buildScrapbookHTML(model, personId);
  const iframe = el('iframe', {
    style:
      'width:100%;height:60vh;border:1px solid var(--glass-line);border-radius:10px;background:#f3ece0;',
  });
  iframe.setAttribute('srcdoc', html);

  const { close } = openModal(overlayRoot, [
    el('h2', {}, [
      'Scrapbook',
      el('span', { class: 'stub-badge' }, 'printable'),
    ]),
    el('div', { class: 'modal-sub' }, model.displayName(model.get(personId))),
    iframe,
    el('div', { class: 'modal-actions' }, [
      el('button', { class: 'btn ghost', onclick: () => close() }, 'Close'),
      el(
        'button',
        {
          class: 'btn',
          onclick: () => {
            const w = window.open('', '_blank');
            if (w) {
              w.document.write(html);
              w.document.close();
            }
          },
        },
        'Open in new tab'
      ),
      el(
        'button',
        {
          class: 'btn primary',
          onclick: () => {
            iframe.contentWindow.focus();
            iframe.contentWindow.print();
          },
        },
        'Print / Save as PDF'
      ),
    ]),
  ]);
}
