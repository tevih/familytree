// The Google Photos connect + pick flow (backed entirely by the stub).
import { el } from './dom.js';
import { openModal } from './modal.js';
import { googlePhotos } from '../integrations/googlePhotos.stub.js';

export function openGooglePhotos(overlayRoot, model, personId, onAttached) {
  const body = el('div', {}, [
    el('div', { class: 'modal-sub' }, 'Sign in to bring photos into this person’s story.'),
    el('div', { style: 'text-align:center;padding:20px 0;' }, [
      el(
        'button',
        {
          class: 'btn primary',
          onclick: async (e) => {
            e.target.textContent = 'Connecting…';
            e.target.disabled = true;
            await googlePhotos.connect();
            renderAlbums();
          },
        },
        'Connect Google Photos'
      ),
    ]),
  ]);

  const { close, card } = openModal(overlayRoot, [
    el('h2', {}, ['Google Photos', el('span', { class: 'stub-badge' }, 'stub')]),
    body,
  ]);

  function renderAlbums() {
    body.replaceChildren(
      el('div', { class: 'modal-sub' }, 'Connected as you@example.com · pick an album'),
      ...googlePhotos.listAlbums().map((a) =>
        el(
          'button',
          {
            class: 'btn',
            style: 'margin:4px 6px 4px 0;',
            onclick: () => renderPhotos(a),
          },
          `${a.title} (${a.count})`
        )
      )
    );
  }

  function renderPhotos(album) {
    const photos = googlePhotos.listPhotos(album.id, 9);
    const grid = el(
      'div',
      { class: 'gphotos-grid' },
      photos.map((ph) =>
        el(
          'div',
          {
            class: 'g-tile',
            style: `background:url(${ph.url}) center/cover;`,
            title: `Attach to ${model.displayName(model.get(personId))}`,
            onclick: () => {
              model.addPhoto(personId, ph);
              close();
              onAttached && onAttached();
            },
          },
          [el('span', {}, String(ph.year))]
        )
      )
    );
    body.replaceChildren(
      el('div', { class: 'modal-sub' }, `${album.title} · tap a photo to attach it`),
      grid,
      el('div', { class: 'modal-actions' }, [
        el('button', { class: 'btn ghost', onclick: () => renderAlbums() }, '← Albums'),
      ])
    );
  }
}
