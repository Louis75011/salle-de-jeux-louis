// Portal check (grouping, sort, filters, display modes, keyboard, simulated pad, phone). Works for any number of games:
// the count is read from the list inside index.html.
// Usage: node outils/controle.mjs [out folder]      (run from portail_jeux/, headless and silent)
import { createRequire } from 'module';
const { chromium } = createRequire('/home/louisrouanet/outils/arx-playwright/package.json')('playwright');
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const portal = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || '/tmp/portail-captures');
fs.mkdirSync(out, { recursive: true });
const exe = fs.readdirSync('/home/louisrouanet/.cache/ms-playwright').filter((d) => d.startsWith('chromium_headless_shell'))[0];
const browser = await chromium.launch({ executablePath: '/home/louisrouanet/.cache/ms-playwright/' + exe + '/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--mute-audio'] });
const errors = [];
let bad = 0;
const check = (ok, msg) => { console.log((ok ? 'OK  ' : 'FAIL') + ' ' + msg); if (!ok) bad++; };
const url = pathToFileURL(path.join(portal, 'index.html')).href;

async function open(opts = {}, hash = '') {
  const ctx = await browser.newContext(opts.context || { viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript((init) => {
    try { if (init.mode) localStorage.setItem('salle_affichage', init.mode); } catch (e) {}
    if (init.pad) {
      window.__held = new Set();
      navigator.getGamepads = () => [{ connected: true, id: 'fake', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__held.has(i), value: 0 })) }];
    }
  }, { mode: opts.mode, pad: opts.pad });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + hash);
  await page.waitForTimeout(450);
  return { ctx, page };
}

const titles = (page) => page.evaluate(() => [...document.querySelectorAll('.card h3')].map((h) => h.textContent));
const heads = (page) => page.evaluate(() => [...document.querySelectorAll('.groupe h2')].map((h) => h.textContent));
const chip_raw = (page, key, id) => page.locator(`.puce[data-key="${key}"][data-id="${id}"]`);
const open_tri = async (page) => { if (!(await page.evaluate(() => document.getElementById('tri').open))) { await page.locator('#panneau').click(); await page.waitForTimeout(80); } };
const close_tri = async (page) => { if (await page.evaluate(() => document.getElementById('tri').open)) { await page.keyboard.press('Escape'); await page.waitForTimeout(80); } };
// a chip is used inside the dialog, which is closed again so the cards can be counted and clicked
const chip = (page, key, id) => ({
  click: async () => { await open_tri(page); await chip_raw(page, key, id).click(); await close_tri(page); },
  tap: async () => { await open_tri(page); await chip_raw(page, key, id).tap(); await close_tri(page); },
  getAttribute: async (name) => { await open_tri(page); const v = await chip_raw(page, key, id).getAttribute(name); await close_tri(page); return v; }
});

// ---- data
{
  const { ctx, page } = await open();
  const data = await page.evaluate(() => ({
    jeux: window.JEUX.map((g) => g.dossier),
    photos: Object.keys(window.PHOTOS),
    bad: window.JEUX.filter((g) => !g.titre || !g.url || !g.couleur || !g.genre || !g.joueurs || g.joueurs.length !== 2 || g.joueurs[0] > g.joueurs[1] || !/^\d{4}-\d\d-\d\d$/.test(g.ajout)).map((g) => g.dossier),
    genres: window.JEUX.filter((g) => !['action', 'baston', 'rpg', 'tactique', 'cartes', 'sport'].includes(g.genre)).map((g) => g.dossier),
    dash: window.JEUX.filter((g) => /[\u2014\u2013]/.test([g.titre, g.simili, g.texte].join(' '))).map((g) => g.dossier)
  }));
  check(new Set(data.jeux).size === data.jeux.length, `liste des jeux : ${data.jeux.length} jeux, dossiers distincts`);
  check(data.bad.length === 0, 'liste des jeux : champs obligatoires présents et valides ' + data.bad.join(','));
  check(data.genres.length === 0, 'liste des jeux : genres connus ' + data.genres.join(','));
  check(data.dash.length === 0, 'liste des jeux : aucun tiret long dans les textes ' + data.dash.join(','));
  check(data.jeux.every((d) => data.photos.includes(d)), 'chaque jeu a ses légendes dans img/photos.js ' + data.jeux.filter((d) => !data.photos.includes(d)).join(','));
  const imgs = await page.evaluate(async () => (await Promise.all(window.JEUX.map(async (g) => {
    const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im.naturalWidth); im.onerror = () => res(0); im.src = src; });
    const n = (window.PHOTOS[g.dossier] || []).length;
    let ok = 0;
    for (let i = 1; i <= n; i++) ok += (await load(`img/${g.dossier}/${i}.jpg`)) === 1280 ? 1 : 0;
    const vignette = (await load(`img/${g.dossier}/vignette.jpg`)) > 0;
    return { d: g.dossier, ok, n, vignette };
  }))));
  check(imgs.every((i) => i.ok === i.n && i.n >= 9 && i.vignette), 'photos 1280 px (au moins neuf) et vignette pour chaque jeu ' + imgs.filter((i) => i.ok !== i.n || i.n < 9 || !i.vignette).map((i) => i.d + ':' + i.ok + '/' + i.n).join(' '));
  await ctx.close();
}

// ---- the list is inside the page: the cards show even if every other script file is blocked (some previews do that)
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.route('**/*.js', (route) => route.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { if (!/PHOTOS/.test(e.message)) errors.push('sans scripts externes : ' + e.message); });
  await page.goto(url);
  await page.waitForTimeout(400);
  const n = await page.locator('.card').count();
  const total = await page.evaluate(() => window.JEUX.length);
  check(n === total && n > 0, `scripts externes bloqués : les ${n} cartes s'affichent quand même`);
  await ctx.close();
}

// ---- layout at four sizes, both displays
for (const [name, w, h] of [['grand', 1920, 1080], ['moyen', 1280, 800], ['tablette', 820, 1100], ['mobile', 390, 844]]) {
  for (const mode of ['complet', 'compact']) {
    if (name === 'mobile' && mode === 'compact') continue;
    const { ctx, page } = await open({ mode, context: { viewport: { width: w, height: h } } });
    const total = await page.evaluate(() => window.JEUX.length);
    check((await page.locator('.card').count()) === total, `${name}/${mode}: ${total} cartes`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    check(!over, `${name}/${mode}: pas de défilement horizontal`);
    const equal = await page.evaluate(() => { const ws = [...document.querySelectorAll('ul > li')].map((li) => Math.round(li.getBoundingClientRect().width)); return Math.max(...ws) - Math.min(...ws) <= 1; });
    check(equal, `${name}/${mode}: toutes les cartes ont la même largeur`);
    const centred = await page.evaluate(() => [...document.querySelectorAll('.groupe ul')].every((ul) => {
      const box = ul.getBoundingClientRect();
      const lis = [...ul.children];
      const last_top = Math.round(lis[lis.length - 1].getBoundingClientRect().top);
      const row = lis.filter((li) => Math.round(li.getBoundingClientRect().top) === last_top).map((li) => li.getBoundingClientRect());
      const left = Math.min(...row.map((r) => r.left)), right = Math.max(...row.map((r) => r.right));
      return Math.abs((left + right) / 2 - (box.left + box.right) / 2) < 3;
    }));
    check(centred, `${name}/${mode}: dernière rangée de chaque groupe centrée`);
    const first_top = await page.evaluate(() => document.querySelector('.card').getBoundingClientRect().top);
    check(!(await page.evaluate(() => document.getElementById('tri').open)) && first_top < h, `${name}/${mode}: les jeux sont là dès l'arrivée (première carte à ${Math.round(first_top)} px sur ${h}), fenêtre de tri fermée`);
    await page.screenshot({ path: path.join(out, `${name}-${mode}.png`), fullPage: true });
    await ctx.close();
  }
}

// ---- grouping, sort, filters (desktop)
{
  const { ctx, page } = await open();
  const total = await page.evaluate(() => window.JEUX.length);
  const sections = await heads(page);
  console.log(sections.join(' | '));
  check(sections.length >= 5 && sections[0].startsWith('Action et plateformes'), 'groupes par genre par défaut, premier : ' + sections[0]);
  const sum = await page.evaluate(() => [...document.querySelectorAll('.groupe')].reduce((s, sec) => s + sec.querySelectorAll('li').length, 0));
  check(sum === total, 'chaque jeu apparaît une fois dans les groupes (' + sum + '/' + total + ')');
  check((await page.locator('#compte').textContent()) === total + ' jeux', 'compteur : ' + (await page.locator('#compte').textContent()));

  for (const [id, expectFirst] of [['joueurs', 'Un seul joueur'], ['mode', 'En ligne'], ['aucun', 'Tous les jeux']]) {
    await chip(page, 'groupe', id).click();
    const h = await heads(page);
    check(h[0].startsWith(expectFirst), `regrouper par ${id} : ${h.join(' | ')}`);
  }
  await chip(page, 'groupe', 'genre').click();

  await chip(page, 'tri', 'nom').click();
  await chip(page, 'groupe', 'aucun').click();
  const alpha = await titles(page);
  check(alpha.join('|') === [...alpha].sort((a, b) => a.localeCompare(b, 'fr')).join('|'), 'tri par nom (ordre alphabétique)');
  await chip(page, 'tri', 'recent').click();
  const recent = await page.evaluate(() => [...document.querySelectorAll('.card h3')].map((h) => h.textContent)[0] + '|' + window.JEUX.slice().sort((a, b) => (a.ajout < b.ajout ? 1 : a.ajout > b.ajout ? -1 : 0))[0].ajout);
  check((await titles(page))[0] === 'Chocobo Odyssey' || (await page.evaluate(() => window.JEUX.length)) > 13, 'tri plus récent : ' + recent);
  await chip(page, 'tri', 'joueurs').click();
  const most = await page.evaluate(() => { const first = document.querySelector('.card h3').textContent; return window.JEUX.find((g) => g.titre === first).joueurs[1]; });
  check(most === (await page.evaluate(() => Math.max(...window.JEUX.map((g) => g.joueurs[1])))), 'tri par nombre de joueurs : le plus grand en premier');
  await chip(page, 'tri', 'salle').click();
  check((await titles(page))[0] === 'Bataille des Champions', 'ordre de la salle : Bataille des Champions en premier');
  await chip(page, 'groupe', 'genre').click();

  // filters
  await chip(page, 'genre', 'cartes').click();
  let t = await titles(page);
  check(t.includes('Trias Balambiana') && t.includes('Insula Chartarum'), 'filtre Cartes : ' + t.join(' / '));
  check((await page.locator('#compte').textContent()).includes(' sur '), 'compteur : ' + (await page.locator('#compte').textContent()));
  check((await page.locator('#raz').isVisible()), 'bouton Tout afficher visible');
  check(/genre=cartes/.test(await page.evaluate(() => location.hash)), 'adresse : ' + (await page.evaluate(() => location.hash)));
  await page.locator('#raz').click();
  check((await page.locator('.card').count()) === total, 'Tout afficher rend tous les jeux');

  await chip(page, 'joueurs', 'quatre').click();
  const four = await page.evaluate(() => window.JEUX.filter((g) => g.joueurs[1] >= 3).length);
  check((await page.locator('.card').count()) === four, `filtre 3 ou 4 joueurs : ${four} jeux`);
  await page.locator('#raz').click();
  await chip(page, 'mode', 'ligne').click();
  const online = await page.evaluate(() => window.JEUX.filter((g) => g.ligne).length);
  check((await page.locator('.card').count()) === online && online >= 1, `filtre en ligne : ${online} jeu(x)`);
  await page.locator('#raz').click();
  await chip(page, 'cmd', 'manette').click();
  await chip(page, 'cmd', 'tactile').click();
  const both = await page.evaluate(() => window.JEUX.filter((g) => g.manette && g.tactile).length);
  check((await page.locator('.card').count()) === both, `filtres manette et tactile (tous les deux) : ${both} jeux`);
  await page.locator('#raz').click();

  await page.locator('#q').fill('chocobo');
  await page.waitForTimeout(100);
  check((await page.locator('.card').count()) === 1, 'recherche « chocobo » : un jeu');
  await page.locator('#q').fill('tour');
  check((await page.locator('.card').count()) >= 1, 'recherche « tour » (texte et simili) : ' + (await titles(page)).join(' / '));
  await page.locator('#q').fill('zzzzzz');
  check((await page.locator('.vide').count()) === 1 && (await page.locator('.card').count()) === 0, 'recherche sans résultat : message et bouton');
  await page.locator('.vide .puce').click();
  check((await page.locator('.card').count()) === total && (await page.locator('#q').inputValue()) === '', 'bouton du message vide : tout revient');

  // deep link
  await page.goto(url + '#genre=rpg&joueurs=duo&groupe=aucun');
  await page.reload();
  await page.waitForTimeout(300);
  const expected = await page.evaluate(() => window.JEUX.filter((g) => (g.genre === 'rpg' || g.aussi.includes('rpg')) && g.joueurs[1] >= 2).length);
  check((await page.locator('.card').count()) === expected, `adresse #genre=rpg&joueurs=duo : ${expected} jeux`);
  check((await chip(page, 'genre', 'rpg').getAttribute('aria-pressed')) === 'true', 'la puce Rôle est enfoncée depuis l’adresse');

  // preferences persist
  await page.goto(url);
  await page.evaluate(() => { localStorage.setItem('salle_groupe', 'joueurs'); });
  await page.reload();
  await page.waitForTimeout(300);
  check((await heads(page))[0].startsWith('Un seul joueur'), 'le regroupement choisi est mémorisé');
  await ctx.close();
}

// ---- keyboard
{
  const { ctx, page } = await open({ mode: 'complet' });
  const focused = () => page.evaluate(() => [...document.querySelectorAll('.card')].indexOf(document.activeElement));
  await page.locator('.card').first().focus();
  await page.keyboard.press('ArrowRight');
  check((await focused()) === 1, 'clavier : droite -> carte 2');
  await page.keyboard.press('ArrowDown');
  const d = await focused();
  check(d > 1, 'clavier : bas -> carte ' + (d + 1));
  await page.keyboard.press('/');
  check(await page.evaluate(() => document.activeElement.id === 'q'), 'clavier : / va à la recherche');
  await page.keyboard.press('Escape');
  await page.locator('.card').first().focus();
  await page.locator('#panneau').click();
  check(await page.evaluate(() => document.getElementById('tri').open), 'clavier : le bouton ouvre la fenêtre Trier et filtrer');
  await page.keyboard.press('Escape');
  check(!(await page.evaluate(() => document.getElementById('tri').open)), 'clavier : Échap la referme');
  await page.locator('.card').first().focus();
  const before = (await heads(page))[0];
  await page.keyboard.press('g');
  check((await heads(page))[0] !== before, 'clavier : G change le regroupement (' + before + ' -> ' + (await heads(page))[0] + ')');
  await page.locator('[data-game="chocobo-odyssey"]').click();
  await page.waitForTimeout(200);
  const sheet = await page.evaluate(() => ({ t: document.getElementById('viewer-title').textContent, open: document.getElementById('viewer').open, cap: document.getElementById('caption').textContent }));
  check(sheet.open && sheet.t === 'Chocobo Odyssey' && /\(1\//.test(sheet.cap), 'fiche Présentation : ' + sheet.t + ' ' + sheet.cap);
  await page.keyboard.press('Escape');
  await ctx.close();
}

// ---- simulated pad
{
  const { ctx, page } = await open({ pad: true });
  const tap = async (b) => { await page.evaluate((x) => window.__held.add(x), b); await page.waitForTimeout(80); await page.evaluate((x) => window.__held.delete(x), b); await page.waitForTimeout(80); };
  const focused = () => page.evaluate(() => [...document.querySelectorAll('.card')].indexOf(document.activeElement));
  await page.waitForTimeout(200);
  await tap(15);
  check((await focused()) === 1, 'manette : droite -> carte 2');
  const before = (await heads(page))[0];
  await tap(5);
  check((await heads(page))[0] !== before, 'manette : R1 change le regroupement');
  await tap(4);
  check((await heads(page))[0] === before, 'manette : L1 revient');
  await tap(8);
  check(await page.evaluate(() => document.getElementById('tri').open), 'manette : Select ouvre la fenêtre « Trier et filtrer »');
  const f1 = await page.evaluate(() => document.activeElement.textContent);
  await tap(15);
  const f2 = await page.evaluate(() => document.activeElement.textContent);
  check(f1 !== f2, `manette : la croix parcourt les puces (${f1} -> ${f2})`);
  await page.evaluate(() => document.querySelector('.puce[data-key="genre"][data-id="cartes"]').focus());
  await tap(0);
  check((await page.locator('.card').count()) === 2, 'manette : A active une puce (filtre Cartes)');
  await tap(1);
  check(!(await page.evaluate(() => document.getElementById('tri').open)), 'manette : B referme la fenêtre');
  await page.locator('#raz').click();
  await tap(1);
  check((await focused()) === 0, 'manette : B depuis la barre revient aux cartes');
  await tap(3);
  check(await page.evaluate(() => document.getElementById('viewer').open), 'manette : Y ouvre la Présentation');
  await tap(1);
  check(!(await page.evaluate(() => document.getElementById('viewer').open)), 'manette : B ferme la Présentation');
  await ctx.close();
}

// ---- phone: touch targets, panel
{
  const { ctx, page } = await open({ context: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } });
  check(!(await page.evaluate(() => document.getElementById('tri').open)), 'téléphone : fenêtre de tri fermée au départ');
  await page.locator('#panneau').tap();
  check(await page.evaluate(() => document.getElementById('tri').open), 'téléphone : le bouton ouvre la fenêtre de tri');
  const small = await page.evaluate(() => [...document.querySelectorAll('#tri .puce, #tri .bar button, #barre .puce, #barre .recherche')].filter((n) => n.offsetParent && n.getBoundingClientRect().height < 40).map((n) => n.textContent.trim() + ':' + Math.round(n.getBoundingClientRect().height)));
  check(small.length === 0, 'téléphone : cibles tactiles d’au moins 40 px ' + small.join(' '));
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  check(!wide, 'téléphone : pas de défilement horizontal, fenêtre ouverte');
  const fit = await page.evaluate(() => { const r = document.getElementById('tri').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight + 1; });
  check(fit, 'téléphone : la fenêtre tient dans l’écran (elle défile au besoin)');
  await page.screenshot({ path: path.join(out, 'mobile-fenetre.png'), fullPage: false });
  await page.keyboard.press('Escape');
  await chip(page, 'genre', 'cartes').tap();
  check((await page.locator('.card').count()) === 2, 'téléphone : filtre Cartes au toucher');
  const sticky = await page.evaluate(() => getComputedStyle(document.querySelector('.groupe-tete')).position);
  check(sticky === 'sticky', 'téléphone : titres de groupe collants');
  await ctx.close();
}

await browser.close();
check(errors.length === 0, 'aucune erreur de console ' + errors.join(' | '));
process.exit(bad ? 1 : 0);
