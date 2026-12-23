'use strict';

/* Textes et réglages du jeu : c'est ici que l'on écrit, le moteur est dans jeu.js. */

const LEVELS = {
  facile: { time: 40, speed: 300 },
  normal: { time: 30, speed: 270 },
  difficile: { time: 22, speed: 240 }
};

const GOAL = 8;

const RECIT = [
  { title: 'Une nuit sans lampes', text: 'Les étoiles sont tombées dans la cour de l’abbaye. Il faut les remettre au ciel avant l’aube.' },
  { title: 'L’abbé Benoît', text: '« Courez, mon enfant, mais ne les échappez pas. »\n\nAd astra per aspera.', ok: 'J’y vais' }
];

const FIN = [
  { title: 'Ad astra per aspera', text: '« Vers les étoiles, par des chemins ardus. »\nLa dernière reprend sa place. L’abbé Benoît souffle sa lanterne : elle ne sert plus à rien.', ok: 'Deo gratias' }
];

const GUIDE = [
  { title: 'Se déplacer', text: 'ZQSD ou les flèches, stick ou croix à la manette, croix à l’écran sur téléphone.' },
  { title: 'Le but', text: 'Ramassez huit étoiles avant la fin du temps.' },
  { title: 'Pause et réglages', text: 'Échap ou Start : volumes, difficulté, commandes, retour au titre.' }
];

const CONTROLS = [
  ['Se déplacer', 'ZQSD ou flèches', 'stick, croix'],
  ['Valider', 'Entrée ou Espace', 'A'],
  ['Pause', 'Échap', 'Start']
];
