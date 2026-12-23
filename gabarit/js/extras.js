'use strict';

/* Liens avec le menu commun, commandes tactiles, version affichée, service worker. */

const GAME_VERSION = '0.1.0';

Salle.init({
  id: '__DEPOT__',
  sfx: true,
  onVolume: ({ music, sfx }) => Object.assign(volume, { music, sfx }),
  difficulty: true,
  controls: CONTROLS,
  onPause: () => { game.paused = true; keys.clear(); },
  onResume: () => { game.paused = false; keys.clear(); },
  onTitle: to_title,
  canTitle: () => game.state !== 'title',
  leaveWarning: 'La partie en cours sera perdue.',
  records: () => [['Victoires', Salle.stat('victoires')], ['Meilleur temps restant', Salle.stat('temps_restant') + ' s']],
  guide: () => GUIDE
});

Tactile.init({
  keys: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS' },
  buttons: [],
  active: () => game.state === 'play'
});

document.getElementById('version').textContent = `v${GAME_VERSION}`;

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
