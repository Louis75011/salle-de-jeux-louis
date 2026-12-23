#!/usr/bin/env node
/*
 * Outil commun de la salle de jeux. Aucune dépendance ; à lancer depuis le dossier du portail,
 * les dépôts des jeux étant à côté (~/Projets/jeux/<dépôt>), ou avec JEUX=/chemin/des/dépôts.
 *
 *   node outils/salle.mjs controle [dépôt...]        vérifie chaque jeu, écrit ETAT.md quand tous sont là
 *   node outils/salle.mjs synchro [dépôt...]         recopie commun/*.js dans chaque jeu (fiche jeu.json, « communs »)
 *   node outils/salle.mjs version <dépôt> <x.y.z | correctif | mineure | majeure>
 *                                                    change le numéro partout où la fiche le déclare
 *   node outils/salle.mjs nouveau <dépôt> "<Titre>" "<Simili de ...>"
 *                                                    crée un jeu jouable à partir de gabarit/
 *   node outils/salle.mjs liste                      bloc des liens et tableau, à recopier dans la compétence
 *
 * Guide complet : GUIDE.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PORTAL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAMES = path.resolve(process.env.JEUX || path.join(PORTAL, '..'));
const COMMON = path.join(PORTAL, 'commun');
const [command, ...args] = process.argv.slice(2);

const read = (file) => fs.readFileSync(file, 'utf8');
const fail = (text) => { console.error(text); process.exit(1); };

function portal_games() {
  const block = read(path.join(PORTAL, 'index.html')).match(/<script id="donnees">([\s\S]*?)<\/script>/);
  const win = {};
  new Function('window', block[1])(win);
  return win.JEUX.map((game) => ({ ...game, depot: new URL(game.url).hostname.split('.')[0] }));
}

const folder = (repo) => path.join(GAMES, repo);
const card_path = (repo) => path.join(folder(repo), 'jeu.json');
const card_of = (repo) => (fs.existsSync(card_path(repo)) ? JSON.parse(read(card_path(repo))) : null);

function chosen() {
  if (args.length) return args;
  return portal_games().map((game) => game.depot);
}

/** Files followed by git, or about to be. */
function files_of(repo) {
  return execFileSync('git', ['-C', folder(repo), 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
    .split('\n').filter((name) => name && fs.existsSync(path.join(folder(repo), name)));
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const version_re = (version, flags = '') => new RegExp(`(?<![\\d.])${escape(version)}(?![\\d]|\\.\\d)`, flags);

function check_game(repo, entry) {
  const problems = [];
  const say = (ok, text) => { if (!ok) problems.push(text); };
  if (!fs.existsSync(folder(repo))) return { repo, missing: true, problems: ['dépôt absent de ' + GAMES] };
  const card = card_of(repo);
  if (!card) return { repo, problems: ['jeu.json absent'] };
  const files = files_of(repo);
  const text_files = files.filter((name) => /\.(html|js|mjs|ts|css|json|webmanifest|md)$/.test(name) && !/package-lock|tailwind\.css/.test(name));
  const text = (name) => read(path.join(folder(repo), name));
  const base = card.compilation ? path.dirname(card.communs[0] || 'public/x').replace(/\/js$/, '') + '/' : '';

  // Common files
  for (const name of card.communs) {
    const same = files.includes(name) && read(path.join(folder(repo), name)) === read(path.join(COMMON, path.basename(name)));
    say(same, `${name} diffère de commun/ (synchro)`);
  }
  say(card.communs.some((name) => name.endsWith('socle.js')), 'socle.js absent de la fiche');

  // Version
  say(/^\d+\.\d+\.\d+$/.test(card.version), 'version de la fiche : x.y.z attendu');
  for (const name of card.versionDans) say(files.includes(name) && version_re(card.version).test(text(name)), `${name} : version ${card.version} absente`);
  const sw = base + 'sw.js';
  say(card.versionDans.includes(sw), 'sw.js hors de « versionDans »');

  // Offline shell: every listed file exists (compiled games list files of the final folder)
  if (files.includes(sw)) {
    const list = (text(sw).match(/(?:SHELL|FILES)\s*=\s*\[([\s\S]*?)\]/) || text(sw).match(/addAll\(\[([\s\S]*?)\]/) || [])[1] || '';
    for (const [, name] of list.matchAll(/['"]([^'"]+)['"]/g)) {
      const clean = name.replace(/\?.*/, '').replace(/^\.?\//, '');
      if (clean) say(fs.existsSync(path.join(folder(repo), base, clean)) || (card.compilation && clean === 'index.html'), `sw.js cite ${clean}, introuvable`);
    }
    // and every script or style of the page is in the list
    if (!card.compilation) {
      for (const [, name] of text('index.html').matchAll(/<(?:script|link)[^>]*?(?:src|href)="((?!https?:|data:)[^"]+\.(?:js|css))(?:\?[^"]*)?"/g)) {
        say(list.includes(name), `${name} chargé par la page, absent de sw.js`);
      }
    }
  } else say(false, 'sw.js absent');

  // Files every game has
  for (const name of ['README.md', 'LICENSE', base + 'manifest.webmanifest', base + 'icons/icon.svg', base + 'img/partage.jpg']) say(files.includes(name), `${name} absent`);
  if (files.includes('README.md')) say(text('README.md').includes(card.url), 'README sans lien « Jouer en ligne »');

  // Nothing private, temporary or loaded from elsewhere
  const stray = files.filter((name) => /(^|\/)(\.claude|\.env[^/]*|codediff\.txt|node_modules)(\/|$)|\.(tmp|orig|log)$/.test(name));
  say(!stray.length, 'fichiers à retirer : ' + stray.join(', '));
  const outside = text_files.filter((name) => /\.(html|js|css)$/.test(name) && !/^(outils|tools|tests)\//.test(name) && /fonts\.googleapis|fonts\.gstatic|cdn\.tailwindcss/.test(text(name)));
  say(!outside.length, 'ressource extérieure dans ' + outside.join(', '));
  const code = text_files.filter((name) => /\.(html|js|ts)$/.test(name) && !/^(outils|tools|tests)\//.test(name)).map(text).join('\n');
  say(/onTitle/.test(code) && /difficulty\s*:/.test(code), 'réglages du menu commun incomplets (onTitle, difficulty)');
  say(/firstGuide/.test(code), 'aucune bulle de première partie');
  if (card.devise) say(code.includes(card.devise), `devise « ${card.devise} » introuvable dans le jeu`);
  else say(false, 'devise absente de la fiche');

  // Syntax
  for (const name of files.filter((n) => /\.m?js$/.test(n))) {
    try { execFileSync('node', ['--check', path.join(folder(repo), name)], { stdio: 'pipe' }); } catch (error) { say(false, `${name} : erreur de syntaxe`); }
  }

  // Portal
  if (entry) {
    say(entry.titre === card.titre, 'titre différent au portail');
    say(entry.tactile === card.communs.some((name) => name.endsWith('tactile.js')) || entry.tactile, 'tactile : fiche du portail à revoir');
  } else say(false, 'absent du portail');
  return { repo, card, entry, problems };
}

function control() {
  const list = portal_games();
  const repos = chosen();
  const results = repos.map((repo) => check_game(repo, list.find((game) => game.depot === repo)));
  for (const { repo, card, problems } of results) {
    console.log(`${problems.length ? 'À REVOIR' : 'OK      '} ${repo}${card ? ' ' + card.version : ''}`);
    problems.forEach((text) => console.log('         - ' + text));
  }
  const bad = results.filter((result) => result.problems.length).length;
  console.log(`${results.length - bad} jeu(x) en règle sur ${results.length}`);
  if (!args.length && !results.some((result) => result.missing)) {
    const has = (card, name) => (card.communs.some((file) => file.endsWith(name)) ? 'oui' : 'non');
    const rows = results.filter(({ card }) => card).map(({ card, entry, problems }) => `| ${card.titre} | ${card.version} | ${has(card, 'socle.js')} | ${has(card, 'intro.js')} | ${entry && entry.tactile ? 'oui' : 'non'} | ${card.compilation ? 'oui' : 'non'} | ${card.devise || '-'} | ${problems.length ? problems.join(' ; ') : 'en règle'} |`);
    fs.writeFileSync(path.join(PORTAL, 'ETAT.md'), `# État des jeux\n\nÉcrit par \`node outils/salle.mjs controle\`, ne pas modifier à la main. « Ouverture » : fichier commun \`intro.js\` (« non » : le jeu a sa propre ouverture). « Compilé » : jeu à construire avant publication.\n\n| Jeu | Version | Socle | Ouverture | Tactile | Compilé | Devise | Contrôle |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`);
    console.log('ETAT.md écrit');
  }
  process.exit(bad ? 1 : 0);
}

function sync() {
  // Older copies kept next to the repositories (some game checks compare with them)
  for (const name of fs.readdirSync(COMMON)) {
    const near = path.join(GAMES, name);
    if (fs.existsSync(near)) fs.copyFileSync(path.join(COMMON, name), near);
  }
  for (const repo of chosen()) {
    const card = card_of(repo);
    if (!card) { console.log(`${repo} : jeu.json absent, ignoré`); continue; }
    const changed = card.communs.filter((name) => {
      const target = path.join(folder(repo), name);
      const source = read(path.join(COMMON, path.basename(name)));
      if (fs.existsSync(target) && read(target) === source) return false;
      fs.writeFileSync(target, source);
      return true;
    });
    console.log(`${repo} : ${changed.length ? changed.join(', ') + ' (penser à monter la version)' : 'déjà à jour'}`);
  }
}

function bump() {
  const [repo, wanted] = args;
  const card = repo && card_of(repo);
  if (!card || !wanted) fail('Usage : version <dépôt> <x.y.z | correctif | mineure | majeure>');
  const [major, minor, patch] = card.version.split('.').map(Number);
  const next = { correctif: [major, minor, patch + 1], mineure: [major, minor + 1, 0], majeure: [major + 1, 0, 0] }[wanted]?.join('.') || wanted;
  if (!/^\d+\.\d+\.\d+$/.test(next)) fail('Numéro attendu : x.y.z');
  const contents = card.versionDans.map((name) => [name, read(path.join(folder(repo), name))]);
  const lost = contents.filter(([, text]) => !version_re(card.version).test(text)).map(([name]) => name);
  if (lost.length) fail(`Rien changé : version ${card.version} introuvable dans ${lost.join(', ')}`);
  for (const [name, text] of contents) fs.writeFileSync(path.join(folder(repo), name), text.replace(version_re(card.version, 'g'), next));
  fs.writeFileSync(card_path(repo), JSON.stringify({ ...card, version: next }, null, 2) + '\n');
  console.log(`${repo} : ${card.version} devient ${next} (${card.versionDans.join(', ')}, jeu.json)`);
}

function create() {
  const [repo, title, like] = args;
  if (!repo || !title || !like) fail('Usage : nouveau <dépôt> "<Titre>" "<Simili de ...>"');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(repo)) fail('Nom de dépôt : minuscules, chiffres et tirets');
  if (fs.existsSync(folder(repo))) fail(`${folder(repo)} existe déjà : rien n'est écrasé`);
  fs.cpSync(path.join(PORTAL, 'gabarit'), folder(repo), { recursive: true });
  fs.renameSync(path.join(folder(repo), 'gitignore'), path.join(folder(repo), '.gitignore'));
  for (const name of ['socle.js', 'intro.js', 'tactile.js']) fs.copyFileSync(path.join(COMMON, name), path.join(folder(repo), 'js', name));
  const fill = { __DEPOT__: repo, __TITRE__: title, __SIMILI__: like };
  for (const name of fs.readdirSync(folder(repo), { recursive: true })) {
    const file = path.join(folder(repo), name);
    if (!/\.(html|js|json|webmanifest|md)$/.test(name) || !fs.statSync(file).isFile()) continue;
    fs.writeFileSync(file, read(file).replace(/__(?:DEPOT|TITRE|SIMILI)__/g, (key) => fill[key]));
  }
  console.log(`${folder(repo)} créé.\nEssayer : cd ${folder(repo)} && python3 -m http.server 8080\nSuite : GUIDE.md, « Ajouter un jeu ».`);
}

function list() {
  const games = portal_games();
  console.log('La salle de jeux (tous les jeux) : https://salle-de-jeux-louis.vercel.app\n');
  games.forEach((game, index) => console.log(`${index + 1}. ${game.titre} (${game.simili}) : ${game.url}`));
  console.log('\n| Jeu | Simili de | Dépôt GitHub | En ligne | Version |\n|---|---|---|---|---|');
  games.forEach((game) => console.log(`| ${game.titre} | ${game.simili} | https://github.com/Louis75011/${game.depot} | ${game.url} | ${card_of(game.depot)?.version || '?'} |`));
}

const commands = { controle: control, synchro: sync, version: bump, nouveau: create, liste: list };
if (commands[command]) commands[command]();
else fail('Commandes : controle, synchro, version, nouveau, liste (voir GUIDE.md)');
