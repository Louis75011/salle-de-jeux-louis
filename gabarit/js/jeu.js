'use strict';

/* Moteur du gabarit : ramasser des étoiles. À remplacer par le vrai jeu, en gardant les points d'accroche
   (start, to_title, game.state, game.paused) que js/extras.js relie au menu commun. */

const canvas = document.getElementById('jeu');
const ctx = canvas.getContext('2d');
const title = document.getElementById('titre');
const keys = new Set();
const volume = { music: 0.8, sfx: 0.8 };
const game = { state: 'title', paused: false, x: 480, y: 270, star: null, found: 0, left: 0 };
let audio = null;

// Physical positions: KeyW is Z on an AZERTY keyboard
const KEYS = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'] };
const held = (name) => KEYS[name].some((code) => keys.has(code));

function first_pad() {
  return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).find((pad) => pad && pad.connected) || null;
}

function direction() {
  let x = held('right') - held('left');
  let y = held('down') - held('up');
  const pad = first_pad();
  if (pad) {
    const pressed = (index) => (pad.buttons[index] && pad.buttons[index].pressed ? 1 : 0);
    const axis = (index) => (Math.abs(pad.axes[index] || 0) > 0.25 ? pad.axes[index] : 0);
    x += axis(0) + pressed(15) - pressed(14);
    y += axis(1) + pressed(13) - pressed(12);
  }
  const size = Math.hypot(x, y);
  return size > 1 ? { x: x / size, y: y / size } : { x, y };
}

function chime(frequency) {
  if (!volume.sfx) return;
  audio = audio || new AudioContext();
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.value = frequency;
  gain.gain.setValueAtTime(0.15 * volume.sfx, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.35);
}

function place_star() {
  game.star = { x: 60 + Math.random() * 840, y: 70 + Math.random() * 410 };
}

function start() {
  Object.assign(game, { state: 'play', x: 480, y: 270, found: 0, left: LEVELS[Salle.difficulty()].time });
  title.hidden = true;
  place_star();
  Salle.firstGuide('recit', RECIT).then(() => Salle.firstGuide('main', GUIDE));
}

function to_title() {
  game.state = 'title';
  title.hidden = false;
  document.getElementById('jouer').focus();
}

function finish(won) {
  game.state = 'over';
  if (won) {
    Salle.add('victoires');
    Salle.best('temps_restant', Math.ceil(game.left), 'max');
  }
  Salle.guide(won ? FIN : [{ title: 'L’aube est là', text: 'Quelques étoiles manquent encore au ciel.', ok: 'Recommencer' }]).then(to_title);
}

function update(dt) {
  const move = direction();
  const speed = LEVELS[Salle.difficulty()].speed;
  game.x = Math.min(940, Math.max(20, game.x + move.x * speed * dt));
  game.y = Math.min(520, Math.max(20, game.y + move.y * speed * dt));
  game.left -= dt;
  if (Math.hypot(game.x - game.star.x, game.y - game.star.y) < 34) {
    game.found += 1;
    chime(440 + game.found * 60);
    if (game.found >= GOAL) finish(true); else place_star();
  } else if (game.left <= 0) finish(false);
}

function draw() {
  ctx.fillStyle = '#121a3a';
  ctx.fillRect(0, 0, 960, 540);
  if (game.star) {
    ctx.fillStyle = '#f6c453';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 8 : 19, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx.lineTo(game.star.x + Math.cos(a) * r, game.star.y + Math.sin(a) * r);
    }
    ctx.fill();
  }
  ctx.fillStyle = '#d7dcf5';
  ctx.beginPath();
  ctx.arc(game.x, game.y, 16, 0, Math.PI * 2);
  ctx.fill();
  if (game.state === 'play') {
    ctx.fillStyle = '#f3ead2';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Étoiles ${game.found} / ${GOAL}   Temps ${Math.max(0, Math.ceil(game.left))}`, 480, 34);
  }
}

let last = performance.now();
let pad_a = false;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const pad = first_pad();
  const a = Boolean(pad && pad.buttons[0] && pad.buttons[0].pressed);
  if (game.state === 'title' && a && !pad_a && !Salle.isOpen() && !SalleIntro.active()) start();
  pad_a = a;
  if (game.state === 'play' && !game.paused && !Salle.isOpen()) update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.code.startsWith('Arrow')) event.preventDefault();
  keys.add(event.code);
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
document.getElementById('jouer').addEventListener('click', start);
document.getElementById('salle').addEventListener('click', () => Salle.goPortal());
requestAnimationFrame(loop);
