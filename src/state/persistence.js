// Persistence for the prototype: the whole tree lives in localStorage, with
// JSON import/export. No backend required.
//
// FUTURE (jekyll-admin integration): swap load()/save() to read/write
// `_data/family_tree.json` through the existing datafiles API
// (GET/PUT `/_api/data/family_tree.json`, see src/ducks/datafiles.js and
// src/constants/api.js). The on-disk shape here is already a flat person list,
// so it maps directly onto a Jekyll `_data` file with the repo's YAML/JSON
// helpers (src/utils/helpers.js: toYAML / toJSON).
const KEY = 'myheritage.tree.v2';

export const persistence = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('MyHeritage: failed to read saved tree', e);
      return null;
    }
  },

  save(model) {
    try {
      localStorage.setItem(KEY, JSON.stringify(model.toJSON()));
      return true;
    } catch (e) {
      console.warn('MyHeritage: failed to save tree', e);
      return false;
    }
  },

  clear() {
    localStorage.removeItem(KEY);
  },

  exportFile(model) {
    const blob = new Blob([JSON.stringify(model.toJSON(), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'myheritage-family-tree.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  // Read a File (from an <input type=file>) and resolve parsed JSON.
  importFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          resolve(JSON.parse(reader.result));
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  },
};
