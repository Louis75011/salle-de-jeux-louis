// Image de partage du portail (1200x630) : tous les jeux de la liste d'index.html, avec leur vignette.
// Usage : node outils/partage.mjs   (écrit img/partage.jpg ; monter ensuite ?v= dans index.html)
import { createRequire } from 'module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/home/louisrouanet/outils/arx-playwright/package.json')('playwright');
const portal = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const cache = '/home/louisrouanet/.cache/ms-playwright';
const exe = fs.readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell')).sort().pop();
const browser = await chromium.launch({ executablePath: `${cache}/${exe}/chrome-headless-shell-linux64/chrome-headless-shell`, args: ['--mute-audio', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(path.join(portal, 'index.html')).href);
const games = await page.evaluate(() => window.JEUX.map((g) => ({ dossier: g.dossier, titre: g.titre.split(' : ')[0], couleur: g.couleur })));

const tile = (g) => `<figure style="--c:${g.couleur}"><img src="${pathToFileURL(path.join(portal, 'img', g.dossier, 'vignette.jpg')).href}"><figcaption>${g.titre}</figcaption></figure>`;
const html = `<!doctype html><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; width: 1200px; height: 630px; overflow: hidden; font-family: 'DejaVu Sans', Arial, sans-serif; color: #eef1ff;
    background: radial-gradient(ellipse at 50% 0%, #26336e 0%, #0b1020 70%); }
  h1 { margin: 0; padding-top: 20px; text-align: center; font-size: 56px; letter-spacing: .02em; }
  p { margin: 2px 0 0; text-align: center; font-size: 24px; color: #aeb8e6; }
  .grid { position: absolute; left: 6px; right: 6px; top: 132px; display: flex; flex-wrap: wrap; justify-content: center; gap: 12px 10px; }
  figure { width: 157px; margin: 0; border: 3px solid var(--c); border-radius: 10px; overflow: hidden; background: #070b18; box-shadow: 0 6px 18px rgba(0,0,0,.5); }
  img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; }
  figcaption { padding: 7px 2px; text-align: center; font-weight: 700; font-size: 11.5px; letter-spacing: -.01em; white-space: nowrap; color: #0b1020; background: var(--c); }
  .url { position: absolute; bottom: 16px; width: 100%; text-align: center; font-size: 21px; color: #aeb8e6; }
</style><h1>La salle de jeux</h1><p>${games.length} jeux gratuits dans le navigateur</p>
<div class="grid">${games.map(tile).join('')}</div><div class="url">salle-de-jeux-louis.vercel.app</div>`;

const file = path.join(portal, 'img', '_partage.html');
fs.writeFileSync(file, html);
await page.goto(pathToFileURL(file).href);
await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
await page.screenshot({ path: path.join(portal, 'img', 'partage.jpg'), type: 'jpeg', quality: 88 });
fs.unlinkSync(file);
await browser.close();
console.log(`img/partage.jpg : ${games.length} jeux`);
