// StoryEditor: a modal to add your own story to a person. Writes through the
// DataModel (which triggers persistence + panel refresh).
import { el } from './dom.js';
import { openModal } from './modal.js';

export function openStoryEditor(overlayRoot, model, personId, onSaved) {
  const person = model.get(personId);
  const name = model.displayName(person);

  const titleInput = el('input', { type: 'text', placeholder: 'A title for this memory' });
  const bodyInput = el('textarea', {
    placeholder: `What do you remember about ${name}? A moment, a habit, a story handed down…`,
  });
  const authorInput = el('input', { type: 'text', placeholder: 'Your name', value: 'you' });

  const { close } = openModal(overlayRoot, [
    el('h2', {}, `Add a story`),
    el('div', { class: 'modal-sub' }, `for ${name}`),
    el('label', {}, 'Title'),
    titleInput,
    el('label', {}, 'Story'),
    bodyInput,
    el('label', {}, 'By'),
    authorInput,
    el('div', { class: 'modal-actions' }, [
      el('button', { class: 'btn ghost', onclick: () => close() }, 'Cancel'),
      el(
        'button',
        {
          class: 'btn primary',
          onclick: () => {
            const body = bodyInput.value.trim();
            if (!body) {
              bodyInput.focus();
              return;
            }
            model.addStory(personId, {
              title: titleInput.value.trim() || 'A memory',
              body,
              author: authorInput.value.trim() || 'you',
            });
            close();
            onSaved && onSaved();
          },
        },
        'Save story'
      ),
    ]),
  ]);

  setTimeout(() => titleInput.focus(), 30);
}
