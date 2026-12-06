/*
 * Génère les icônes d'écran d'accueil (PNG) sans dépendance : node tools/make-icons.js
 * Dessin : fond bleu iOS et, en blanc, le même pictogramme de scan que le bouton « Scanner » de index.html
 * (4 coins de cadrage + 4 carrés, sur une grille de 24 unités, comme le viewBox 0 0 24 24 du SVG).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BG = [0, 122, 255];
const FG = [255, 255, 255];
const GLYPH_RATIO = 0.62; // part de la largeur de l'icône occupée par le pictogramme
const SUPERSAMPLE = 4;    // 4x4 échantillons par pixel pour lisser les bords

// Rectangles [x1, y1, x2, y2] du SVG (path de .scan-icon dans index.html).
const RECTS = [
  // coin haut gauche
  [2, 2, 8, 4], [2, 2, 4, 8],
  // coin haut droit
  [16, 2, 22, 4], [20, 2, 22, 8],
  // coin bas gauche
  [2, 20, 8, 22], [2, 16, 4, 22],
  // coin bas droit
  [16, 20, 22, 22], [20, 16, 22, 22],
  // 4 carrés
  [7, 7, 11, 11], [13, 7, 17, 11], [7, 13, 11, 17], [13, 13, 17, 17],
];
// Le dessin occupe x/y de 2 à 22 : son centre est 12, sa taille 20 unités.
function inGlyph(u, v) {
  for (const [x1, y1, x2, y2] of RECTS) {
    if (u >= x1 && u < x2 && v >= y1 && v < y2) return true;
  }
  return false;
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

const outDir = path.join(__dirname, '..', 'img');
fs.mkdirSync(outDir, { recursive: true });
for (const size of [76, 120, 152, 180]) {
  const unit = (size * GLYPH_RATIO) / 20; // pixels par unité de la grille 24
  const buf = png(size, (x, y) => {
    let hits = 0;
    for (let sy = 0; sy < SUPERSAMPLE; sy++) {
      for (let sx = 0; sx < SUPERSAMPLE; sx++) {
        const px = x + (sx + 0.5) / SUPERSAMPLE;
        const py = y + (sy + 0.5) / SUPERSAMPLE;
        if (inGlyph(12 + (px - size / 2) / unit, 12 + (py - size / 2) / unit)) hits++;
      }
    }
    const a = hits / (SUPERSAMPLE * SUPERSAMPLE);
    return BG.map((c, i) => Math.round(c + (FG[i] - c) * a));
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
