/*
 * Génère offline.appcache (mode hors connexion pour iOS 5 / iOS 9) : node tools/make-manifest.js
 *
 * L'AppCache est la seule technique hors ligne des vieux iPad (les service workers arrivent avec iOS 11.3).
 * Points importants :
 *  - L'iPad ne voit une mise à jour du site QUE si ce fichier change d'un octet : la ligne « # version »
 *    est une empreinte (hash) de tous les fichiers listés, recalculée ici. Relancer ce script après chaque
 *    modification du site (tools/check.js échoue si le manifeste n'est plus à jour).
 *  - Les URL doivent correspondre EXACTEMENT à celles demandées par les pages, query string comprise
 *    (ex. js/app.js?v=2) : elles sont lues directement dans les balises <script>/<link>/<img> des pages.
 *  - Si un seul fichier listé manque (404), toute la mise à jour échoue : on vérifie qu'ils existent tous.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const MANIFEST = 'offline.appcache';

// Pages du site, et les URL par lesquelles on y arrive (liens internes du site).
const PAGES = [
  { file: 'index.html', urls: ['./', 'index.html'] },
  { file: 'test.html', urls: ['test.html'] },
  { file: 'tests/index.html', urls: ['tests/', 'tests/index.html', 'tests/?ancien=1'] },
];

// Fichiers chargés par JavaScript (introuvables dans les balises) : images de l'autotest.
function extraFiles() {
  return fs.readdirSync(path.join(ROOT, 'tests', 'fixtures'))
    .filter((f) => f.endsWith('.png'))
    .sort()
    .map((f) => 'tests/fixtures/' + f);
}

// Ressources référencées par une page : <script src>, <link href> (sauf apple-touch-icon en data URI), <img src>.
function pageResources(pageFile) {
  const html = fs.readFileSync(path.join(ROOT, pageFile), 'utf8');
  const dir = path.posix.dirname(pageFile);
  const found = [];
  const re = /<(script|link|img)\b[^>]*?\s(src|href)="([^"]+)"/gi;
  let m;
  while ((m = re.exec(html))) {
    const url = m[3];
    if (/^(data:|https?:|mailto:|#)/i.test(url)) continue;
    const tag = html.slice(m.index, html.indexOf('>', m.index) + 1);
    if (m[1].toLowerCase() === 'link' && !/rel="(stylesheet|icon)"/i.test(tag)) continue;
    found.push(path.posix.normalize(path.posix.join(dir, url)));
  }
  return found;
}

function fileOf(url) {
  // URL relative au manifeste -> fichier sur disque (sans query string ; dossier -> index.html).
  let f = url.split('?')[0];
  if (f === './' || f === '') f = 'index.html';
  else if (f.endsWith('/')) f += 'index.html';
  return f;
}

function build() {
  const urls = [];
  const add = (u) => { if (!urls.includes(u)) urls.push(u); };
  for (const p of PAGES) p.urls.forEach(add);
  for (const p of PAGES) pageResources(p.file).forEach(add);
  extraFiles().forEach(add);

  const missing = urls.filter((u) => !fs.existsSync(path.join(ROOT, fileOf(u))));
  if (missing.length) throw new Error('Fichiers listés introuvables : ' + missing.join(', '));

  // Empreinte : liste des URL + contenu de chaque fichier (fins de ligne normalisées).
  const hash = crypto.createHash('sha1');
  for (const u of urls) {
    hash.update(u + '\n');
    hash.update(fs.readFileSync(path.join(ROOT, fileOf(u))).toString('latin1').replace(/\r\n/g, '\n'));
  }
  const version = hash.digest('hex').slice(0, 12);

  return [
    'CACHE MANIFEST',
    '# Fichier genere par tools/make-manifest.js, ne pas modifier a la main.',
    '# version ' + version,
    '',
    'CACHE:',
    ...urls,
    '',
    '# Tout le reste (liens externes, GitHub...) passe par le reseau.',
    'NETWORK:',
    '*',
    '',
  ].join('\n');
}

module.exports = { build, MANIFEST, ROOT };

if (require.main === module) {
  const text = build();
  fs.writeFileSync(path.join(ROOT, MANIFEST), text);
  console.log(MANIFEST + ' : ' + text.split('\n').filter((l) => l && !l.startsWith('#') && !/^[A-Z]+:$/.test(l) && l !== '*' && l !== 'CACHE MANIFEST').length + ' entrées, ' + text.match(/# version (\w+)/)[0]);
}
