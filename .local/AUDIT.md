# Audit de faisabilité — Lecteur QR pour iPad 2 / iOS 9.3.5

Date : 2026-12-06

## 1. L'appareil

| Élément | Valeur | Conséquence |
|---|---|---|
| Modèle | MC769NF/A = **iPad 2** Wi-Fi 16 Go (2011) | A5, 512 Mo de RAM : peu de mémoire et un CPU lent |
| iOS | **9.3.5** (13G36), c'est la dernière version possible sur iPad 2 | Safari 9 ne sera jamais mis à jour |
| Caméra arrière | 0,7 Mpx (960×720), **sans autofocus** | Le QR code doit être assez grand et pris à ~25–50 cm |
| Banque de certificats | 2015111600 | Racines TLS de 2015 : pas de Let's Encrypt ISRG Root X1 |

## 2. Verdict : **faisable, avec deux compromis**

### Compromis 1 — Pas de scan vidéo en direct, scan par photo
- `getUserMedia` (flux caméra dans la page) n'existe pas dans Safari iOS avant **iOS 11**. Le scan « live » est **impossible** sur iOS 9.
- Solution qui marche sur iOS 6+ : `<input type="file" accept="image/*" capture="camera">`.
  Le bouton « Scanner » ouvre l'appareil photo natif. L'utilisateur prend la photo,
  puis le JS la décode (canvas puis jsQR). Ça fait 2 tapotements de plus qu'un scan live, mais c'est fiable.

### Compromis 2 — Le bouton ne peut pas créer le raccourci lui-même
- Aucune version d'iOS ne permet à une page web de déclencher « Ajouter à l'écran d'accueil »
  (pas de `beforeinstallprompt` dans Safari).
- Solution : le bouton affiche un **guide visuel** (flèche vers l'icône Partager en haut à droite
  sur iPad, puis « Sur l'écran d'accueil »). On ajoute les balises qui font que le raccourci
  se lance **comme une app** (plein écran, sans barre Safari, avec une icône) :
  - `<meta name="apple-mobile-web-app-capable" content="yes">`
  - `<meta name="apple-mobile-web-app-title" content="QR Scan">`
  - `<link rel="apple-touch-icon" sizes="76x76|152x152">`, pour un iPad 2 non Retina il faut 76×76
  - détection `window.navigator.standalone` pour masquer le bouton une fois installé.

## 3. Hébergement HTTPS : point critique, vérifié le 2026-12-06

> **Résultat sur l'appareil (2026-12-06) : GitHub Pages fonctionne sur l'iPad.** L'hypothèse ci-dessous
> (« Let's Encrypt refusé par iOS 9 ») était fausse, du moins pour `*.github.io`. Décision : on héberge sur GitHub Pages
> et on abandonne Vercel. L'analyse d'origine est conservée ci-dessous pour mémoire.

Le trust store de 2015 bloque les certificats récents. Chaînes relevées avec `openssl s_client` :

| Hébergeur | Chaîne | Racine reconnue par iOS 9 ? | TLS 1.2 et chiffrement acceptés par iOS 9 |
|---|---|---|---|
| **Vercel** `*.vercel.app` | GTS WR1 → GTS Root R1 → **cross-sign GlobalSign Root CA (1998)** | ✅ très probable (GlobalSign R1 est ancienne) | ✅ ECDHE-RSA-AES128-GCM-SHA256, RSA 2048 |
| **Netlify** `*.netlify.app` | DigiCert G2 TLS CA1 → **DigiCert Global Root G2 (2013)** | ✅ probable | ✅ ECDHE-ECDSA-AES128-GCM-SHA256, P-256 |
| GitHub Pages `*.github.io` | Let's Encrypt YR1 → Root YR → **ISRG Root X1** | ❌ ISRG X1 absente d'iOS 9 | — |

- **Recommandation : Vercel** (ou Netlify en repli). Le code reste sur GitHub, mais on n'utilise **pas** GitHub Pages.
- ⚠️ Un **domaine personnalisé** sur Vercel ou Netlify recevrait un certificat **Let's Encrypt**,
  qui serait refusé par l'iPad. Il faut rester sur le sous-domaine `*.vercel.app` / `*.netlify.app`.
- **Test n°1 sur l'iPad** : ouvrir `test.html` une fois déployé sur `https://xxx.vercel.app`.
  S'il s'affiche sans alerte de certificat, l'hébergement est validé.
  ⚠️ Ne pas tester avec **vercel.com**, qui utilise Let's Encrypt : l'alerte y est attendue, et la page est blanche
  parce que le site est trop moderne pour Safari 9.
- Plan B si ça échoue : installer manuellement le certificat racine manquant sur l'iPad
  (fichier `.cer` envoyé par mail, puis profil). Sur iOS 9, un profil installé est approuvé directement.

## 4. Choix techniques compatibles Safari 9

- **JavaScript ES5 uniquement** : pas de `=>`, `let/const` en mode non strict, classes, template literals,
  `async/await`, `fetch` (absent de Safari 9, mais on n'en a pas besoin), modules ES.
  **Aucun build** : HTML, CSS et JS statiques, déployés tels quels.
- **Décodage QR : jsQR 1.4.0** (licence Apache-2.0, UMD ES5, environ 250 Ko non minifié), copié localement dans le repo.
  ⚠️ Son option `onlyInvert` plante (bug de la 1.4.0) : il faut utiliser `invertFirst`.
  - ⚠️ Vérifié dans le code : jsQR appelle `Uint8ClampedArray.from` et `.forEach`/`.slice` sur des
    typed arrays, qui n'existent qu'à partir de **Safari 10**. Il faut un **petit polyfill**
    (copie des méthodes d'`Array.prototype` sur `Uint8ClampedArray`), à charger avant jsQR.
- **Image** : `URL.createObjectURL` (ou `FileReader`), puis `<img>`, puis `<canvas>` réduit à environ 800 px max
  (mémoire de l'A5), puis `getImageData`, puis `jsQR(data, w, h, {inversionAttempts: "attemptBoth"})`.
  L'orientation EXIF n'est pas gênante, un QR se lit dans n'importe quel sens.
- **CSS** : flexbox OK (préfixe `-webkit-` utile), pas de `grid` (Safari 10.1+), pas de variables CSS
  (Safari 9.1 les a, mais on peut s'en passer). Grosses cibles tactiles.
- **Résultat** : si c'est une URL, bouton « Ouvrir ». Sinon, le texte s'affiche sélectionnable.
  `document.execCommand('copy')` n'existe pas sur iOS 9, donc pas de bouton « Copier » fiable.
  Historique des scans possible en `localStorage` (OK en iOS 9, attention : il est séparé entre Safari et le mode app).
- **Hors-ligne** : pas de Service Worker (il arrive avec iOS 11.3). AppCache (`manifest=`) fonctionne sur iOS 9,
  c'est optionnel et à garder pour plus tard.

## 5. Risques restants, à valider sur l'appareil

1. Certificat Vercel accepté par Safari 9 (test n°1 ci-dessus).
2. `input capture` en **mode app** (lancé depuis l'écran d'accueil) : en principe OK sur iOS 9, à confirmer.
3. Qualité de lecture avec une caméra sans autofocus : prévoir une aide à l'écran
   (« tenez l'iPad à 30 cm, QR bien éclairé ») et éventuellement plusieurs tentatives à des échelles différentes.

## 6. Structure prévue

```
/index.html          page unique
/css/app.css
/js/polyfills.js     typed arrays pour Safari 9
/js/jsQR.js          lib copiée (MIT)
/js/app.js           ES5
/img/icon-76.png, icon-152.png, icon-180.png
/vercel.json         (optionnel) en-têtes de cache
/.local/             mémoire du projet (cet audit + notes)
```
