// Google Photos — STUB ONLY. No real OAuth, no network. Simulates a connect
// flow and returns mock albums/photos so the "connect your photos" experience
// can be demonstrated end to end. Swap this module for a real Google Photos
// Library API client later.
import { portraitDataURL } from '../graph/portrait.js';

let _connected = false;

export const googlePhotos = {
  isConnected() {
    return _connected;
  },

  // Fake OAuth: resolves after a short delay with a fake token.
  connect() {
    return new Promise((resolve) => {
      setTimeout(() => {
        _connected = true;
        resolve({ token: 'stub-token-' + Math.floor(performance.now()), account: 'you@example.com' });
      }, 700);
    });
  },

  disconnect() {
    _connected = false;
  },

  // Mock album list.
  listAlbums() {
    return [
      { id: 'a1', title: 'Family Reunions', count: 24 },
      { id: 'a2', title: 'The Old Country', count: 12 },
      { id: 'a3', title: 'Grandma’s Kitchen', count: 31 },
    ];
  },

  // Mock photos for an album — procedurally generated so nothing is fetched.
  listPhotos(albumId, count = 9) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        id: `${albumId}-${i}`,
        caption: 'Untitled memory',
        year: 1950 + ((i * 7) % 60),
        url: portraitDataURL(160, {
          seedStr: `${albumId}-photo-${i}`,
          name: { given: 'M', family: String.fromCharCode(65 + i) },
          bw: i % 2 === 0,
        }),
        source: 'googlePhotos',
      });
    }
    return out;
  },
};
