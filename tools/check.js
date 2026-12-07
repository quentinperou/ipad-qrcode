/*
 * Vérifications hors iPad :  cd tools && npm install && npm run check
 *  1. tout le JS du site est en ES5 (Safari 9) ;
 *  2. régénère les images de test dans tests/fixtures ;
 *  3. décode chaque image avec jsQR + polyfills dans un contexte où les
 *     méthodes absentes de Safari 9 ont été supprimées ;
 *  4. contrôle : sans polyfill, jsQR doit planter.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const acorn = require('acorn');
const QRCode = require('qrcode');

const ROOT = process.argv[2] || path.join(__dirname, '..');
const files = ['js/offline.js', 'js/standalone.js', 'js/i18n.js', 'js/polyfills.js', 'js/jsQR.js', 'js/decoder.js', 'js/app.js'];
let ok = true;
for (const f of files) {
  try {
    acorn.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'), { ecmaVersion: 5 });
    console.log('ES5 OK   ', f);
  } catch (e) { ok = false; console.log('ES5 FAIL ', f, e.message); }
}
// Scripts inline des pages HTML
for (const f of ['index.html', 'test.html', 'tests/index.html']) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const html = fs.readFileSync(p, 'utf8');
  const re = /<script>([\s\S]*?)<\/script>/g; let m; let i = 0;
  while ((m = re.exec(html))) {
    i++;
    try { acorn.parse(m[1], { ecmaVersion: 5 }); console.log('ES5 OK   ', f, 'inline #' + i); }
    catch (e) { ok = false; console.log('ES5 FAIL ', f, 'inline #' + i, e.message); }
  }
}

// Pas d'emoji ni de symboles graphiques : les iPad 1 et 2 (iOS 5/9) ne les affichent pas tous.
const SYMBOLS = /[←-⯿✀-➿️＀-￯]|[\u{1F000}-\u{1FFFF}]/u;
for (const f of ['index.html', 'test.html', 'tests/index.html', 'css/app.css', 'js/app.js', 'js/decoder.js', 'js/polyfills.js', 'js/i18n.js', 'js/standalone.js', 'js/offline.js']) {
  const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  const bad = lines.map((l, i) => (SYMBOLS.test(l) ? i + 1 : 0)).filter(Boolean);
  if (bad.length) { ok = false; console.log('EMOJI    ', f, 'lignes', bad.join(', ')); }
  else console.log('SANS EMOJI', f);
}

// ---------- PNG ----------
const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
function writePng(file, w, h, gray) {
  const raw = Buffer.alloc((w + 1) * h); let o = 0;
  for (let y = 0; y < h; y++) { raw[o++] = 0; for (let x = 0; x < w; x++) raw[o++] = gray[y * w + x]; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

// Rend un QR (matrice) dans une image en niveaux de gris, avec rotation, contraste, bruit, flou.
function render(text, o) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const n = qr.modules.size; const data = qr.modules.data;
  const W = o.w, H = o.h; const img = new Float64Array(W * H);
  const side = o.qrSide; const cx = o.cx ?? W / 2, cy = o.cy ?? H / 2;
  const a = (o.angle || 0) * Math.PI / 180; const cos = Math.cos(a), sin = Math.sin(a);
  const quiet = 4; const total = n + quiet * 2;
  let seed = 42; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - cx, dy = y - cy;
    const u = (dx * cos + dy * sin) / side * total + total / 2;
    const v = (-dx * sin + dy * cos) / side * total + total / 2;
    let dark = false; let inside = u >= 0 && v >= 0 && u < total && v < total;
    const mx = Math.floor(u) - quiet, my = Math.floor(v) - quiet;
    if (mx >= 0 && my >= 0 && mx < n && my < n) dark = !!data[my * n + mx];
    let val = inside ? (dark ? o.dark : o.light) : o.bg + (o.bgNoise ? (rnd() - 0.5) * o.bgNoise : 0);
    if (o.gradient) val += (x / W - 0.5) * o.gradient;
    if (o.invert) val = 255 - val;
    if (o.noise) val += (rnd() - 0.5) * o.noise;
    img[y * W + x] = val;
  }
  let out = img;
  for (let pass = 0; pass < (o.blur || 0); pass++) {
    const b = new Float64Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let s = 0, c = 0;
      for (let k = -1; k <= 1; k++) for (let l = -1; l <= 1; l++) { const xx = x + l, yy = y + k; if (xx >= 0 && yy >= 0 && xx < W && yy < H) { s += out[yy * W + xx]; c++; } }
      b[y * W + x] = s / c;
    }
    out = b;
  }
  const g = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) g[i] = Math.max(0, Math.min(255, Math.round(out[i])));
  return { w: W, h: H, gray: g };
}

const fixtures = [
  { name: 'url', text: 'https://example.com/bonjour?ipad=2', expect: true, o: { w: 400, h: 400, qrSide: 360, dark: 0, light: 255, bg: 255 } },
  { name: 'wifi', text: 'WIFI:T:WPA;S:Livebox-Test;P:motdepasse\\;123;;', expect: true, o: { w: 400, h: 400, qrSide: 360, dark: 0, light: 255, bg: 255 } },
  { name: 'texte-accents', text: 'Café crème à 2,50 € — merci !', expect: true, o: { w: 400, h: 400, qrSide: 360, dark: 0, light: 255, bg: 255 } },
  { name: 'photo-difficile', text: 'https://exemple.fr/produit/12345', expect: true, o: { w: 960, h: 720, qrSide: 260, cx: 520, cy: 380, angle: 17, dark: 60, light: 190, bg: 140, bgNoise: 40, gradient: 50, blur: 2, noise: 30 } },
  { name: 'photo-petit-qr', text: 'https://exemple.fr/petit', expect: true, o: { w: 960, h: 720, qrSide: 170, cx: 300, cy: 250, angle: 8, dark: 40, light: 210, bg: 150, bgNoise: 40, gradient: 30, blur: 2, noise: 30 } },
  { name: 'inverse', text: 'QR inversé blanc sur noir', expect: true, o: { w: 400, h: 400, qrSide: 360, dark: 0, light: 255, bg: 255, invert: true } },
  { name: 'sans-qr', text: null, expect: false, o: null },
];

const outDir = path.join(ROOT, 'tests', 'fixtures');
fs.mkdirSync(outDir, { recursive: true });
const rendered = {};
for (const f of fixtures) {
  let r;
  if (f.text === null) {
    let seed = 1; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const g = new Uint8Array(640 * 480); for (let i = 0; i < g.length; i++) g[i] = Math.round(120 + (rnd() - 0.5) * 120);
    r = { w: 640, h: 480, gray: g };
  } else r = render(f.text, f.o);
  writePng(path.join(outDir, f.name + '.png'), r.w, r.h, r.gray);
  rendered[f.name] = r;
}
fs.writeFileSync(path.join(outDir, 'expected.json'), JSON.stringify(fixtures.map((f) => ({ name: f.name, text: f.text })), null, 2));

// ---------- Contexte "Safari 9" ----------
const ctx = vm.createContext({});
vm.runInContext(`
  var TA = Object.getPrototypeOf(Uint8Array);
  ['from','of'].forEach(function (k) { delete TA[k]; });
  ['forEach','every','some','reduce','reduceRight','indexOf','lastIndexOf','join','find','findIndex','includes','fill','reverse','slice','map','filter','sort','at','findLast','findLastIndex','toSorted','toReversed','with','entries','keys','values','copyWithin'].forEach(function (k) { delete TA.prototype[k]; });
  var removed = typeof Uint8ClampedArray.from === 'undefined' && typeof new Uint8ClampedArray(1).forEach === 'undefined';
  this.window = this; this.self = this;
`, ctx);
console.log('Méthodes modernes supprimées :', vm.runInContext('removed', ctx));
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/polyfills.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/jsQR.js'), 'utf8'), ctx);
console.log('jsQR chargé :', vm.runInContext('typeof jsQR', ctx));

for (const f of fixtures) {
  const r = rendered[f.name];
  const rgba = new Uint8ClampedArray(r.w * r.h * 4);
  for (let i = 0; i < r.w * r.h; i++) { rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = r.gray[i]; rgba[i * 4 + 3] = 255; }
  ctx.__d = vm.runInContext('Uint8ClampedArray', ctx).from ? null : null;
  ctx.__px = rgba; ctx.__w = r.w; ctx.__h = r.h;
  const t0 = Date.now();
  let res, err;
  try { res = vm.runInContext('var __r = jsQR(new Uint8ClampedArray(__px), __w, __h, {inversionAttempts: "attemptBoth"}); __r && __r.data', ctx); }
  catch (e) { err = e; }
  const ms = Date.now() - t0;
  const pass = err ? false : f.expect ? res === f.text : !res;
  if (!pass) ok = false;
  console.log((pass ? 'PASS ' : 'FAIL ') + f.name.padEnd(16) + ` ${ms}ms  ` + (err ? 'ERREUR ' + err.message : JSON.stringify(res)));
}

// ---------- Contrôle : sans polyfill, jsQR doit planter (preuve que le polyfill sert) ----------
{
const buf = fs.readFileSync(path.join(ROOT, 'tests/fixtures/url.png'));
// PNG gris 8 bits, filtre 0 (écrit par check.js)
const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
let idat = []; let o = 8; while (o < buf.length) { const l = buf.readUInt32BE(o); const t = buf.toString('ascii', o + 4, o + 8); if (t === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + l)); o += 12 + l; }
const raw = zlib.inflateSync(Buffer.concat(idat)); const px = new Uint8ClampedArray(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = raw[y * (w + 1) + 1 + x]; const i = (y * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = g; px[i + 3] = 255; }
for (const withPoly of [false, true]) {
  const c = vm.createContext({});
  vm.runInContext("var TA=Object.getPrototypeOf(Uint8Array);['from','of'].forEach(function(k){delete TA[k]});['forEach','slice','map','filter','fill','reduce','indexOf','every','some','join','find','findIndex','includes','reverse','sort','lastIndexOf','reduceRight'].forEach(function(k){delete TA.prototype[k]});this.window=this;", c);
  if (withPoly) vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/polyfills.js'), 'utf8'), c);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/jsQR.js'), 'utf8'), c);
  c.__px = px; c.__w = w; c.__h = h;
  try { const r = vm.runInContext('var q = jsQR(new Uint8ClampedArray(__px), __w, __h); q && q.data', c); console.log(withPoly ? 'AVEC polyfill :' : 'SANS polyfill :', 'décodé ->', r); if (!withPoly || r !== 'https://example.com/bonjour?ipad=2') ok = false; }
  catch (e) { console.log(withPoly ? 'AVEC polyfill :' : 'SANS polyfill :', 'PLANTE ->', e.message); if (withPoly) ok = false; }
}

}
// ---------- Mode hors connexion : offline.appcache doit être à jour ----------
// (sinon l'iPad ne voit pas la mise à jour, ou une entrée manquante fait échouer tout le cache)
{
  const { build, MANIFEST } = require('./make-manifest.js');
  let expected = null;
  try { expected = build(); } catch (e) { ok = false; console.log('MANIFESTE ERREUR', e.message); }
  if (expected !== null) {
    const p = path.join(ROOT, MANIFEST);
    const current = fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n') : '';
    if (current === expected) console.log('MANIFESTE à jour', expected.match(/# version (\w+)/)[1]);
    else { ok = false; console.log('MANIFESTE PAS À JOUR : lancer  node tools/make-manifest.js'); }
  }
}

console.log(ok ? '\nTOUT EST OK' : '\nDES ÉCHECS');
process.exit(ok ? 0 : 1);
