/*
 * Génère les icônes d'écran d'accueil (PNG) sans dépendance : node tools/make-icons.js
 * Dessin : fond bleu iOS, motif de QR code blanc (3 repères de coin + modules).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const GRID = 25; // 21 modules (QR version 1) + 2 de marge de chaque côté
const BG = [0, 122, 255];
const FG = [255, 255, 255];

// Matrice 21x21 : repères de coin + motif fixe pseudo-aléatoire.
function buildMatrix() {
  const n = 21;
  const m = [];
  for (let y = 0; y < n; y++) m.push(new Array(n).fill(0));
  function finder(ox, oy) {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
      const edge = x === 0 || y === 0 || x === 6 || y === 6;
      const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
      m[oy + y][ox + x] = edge || core ? 1 : 0;
    }
  }
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    if (!inFinder) m[y][x] = rnd() > 0.55 ? 1 : 0;
  }
  return m;
}

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixelAt) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixelAt(x, y);
      raw[o++] = r; raw[o++] = g; raw[o++] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const matrix = buildMatrix();
const outDir = path.join(__dirname, '..', 'img');
fs.mkdirSync(outDir, { recursive: true });
for (const size of [76, 120, 152, 180]) {
  const buf = png(size, (x, y) => {
    const gx = Math.floor((x * GRID) / size) - 2;
    const gy = Math.floor((y * GRID) / size) - 2;
    const on = gx >= 0 && gy >= 0 && gx < 21 && gy < 21 && matrix[gy][gx] === 1;
    return on ? FG : BG;
  });
  fs.writeFileSync(path.join(outDir, `icon-${size}.png`), buf);
  console.log(`img/icon-${size}.png`, buf.length, 'octets');
}

// Réinjecte les icônes en data URI dans index.html, entre <!-- ICONS:START --> et <!-- ICONS:END -->.
// (iOS 9 télécharge l'icône par une requête séparée qui peut échouer : intégrée à la page, elle est toujours trouvée.)
const indexPath = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(indexPath, 'utf8');
const uri = (n) => 'data:image/png;base64,' + fs.readFileSync(path.join(outDir, `icon-${n}.png`)).toString('base64');
const tags = [
  '<!-- Icônes intégrées en data URI : iOS 9 télécharge l\'icône par une requête séparée qui peut échouer',
  '     (il prend alors une capture d\'écran). Générées par tools/make-icons.js, ne pas éditer à la main. -->',
  ...[76, 120, 152, 180].map((n) => `<link rel="apple-touch-icon" sizes="${n}x${n}" href="${uri(n)}">`),
  ...[76, 152].map((n) => `<link rel="apple-touch-icon-precomposed" sizes="${n}x${n}" href="${uri(n)}">`),
  `<link rel="apple-touch-icon-precomposed" href="${uri(152)}">`,
];
const re = /<!-- ICONS:START -->[\s\S]*?<!-- ICONS:END -->/;
if (!re.test(html)) throw new Error('Marqueurs ICONS:START / ICONS:END absents de index.html');
fs.writeFileSync(indexPath, html.replace(re, '<!-- ICONS:START -->\n' + tags.join('\n') + '\n<!-- ICONS:END -->'));
console.log('index.html : icônes intégrées');
