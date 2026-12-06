# Mémoire du projet ipad-qrcode

Fichier tenu par Claude : décisions et faits à relire en début de session.

## Contexte
- Objectif : site web qui lit des QR codes avec la caméra d'un **iPad 2 sous iOS 9.3.5 (Safari 9)**,
  et un bouton qui aide à l'installer sur l'écran d'accueil pour qu'il se lance comme une app.
- Code hébergé sur GitHub, déploiement prévu sur Vercel (ou Netlify en repli).
- Audit complet : voir `AUDIT.md`. Documentation utilisateur : `README.md`.

## Décisions (2026-12-06)
- Scan **par photo** (`input type=file capture`) : getUserMedia est absent avant iOS 11.
- Le champ fichier est posé, **transparent, par-dessus le bouton**, au lieu d'utiliser un `<label>` :
  les labels ne sont pas toujours cliquables sur les vieux iOS.
- Bouton « Installer » = **guide visuel**, car iOS ne permet pas de créer le raccourci par script.
  La flèche pointe en haut à droite sur iPad (`.overlay-ipad .arrow { right: 96px }`), position à valider sur l'appareil.
- **ES5 pur, sans build**. jsQR 1.4.0 + `js/polyfills.js` (typed arrays). Le polyfill est **indispensable** :
  sans lui, jsQR plante (`Uint8ClampedArray.from is not a function`), vérifié par `tools/check.js`.
- **Bug jsQR 1.4.0** : `inversionAttempts: "onlyInvert"` plante (l'image inversée n'est jamais calculée).
  Il faut utiliser `"invertFirst"`.
- Stratégie de décodage (`js/decoder.js`) : 480 px puis 800 puis 320 en `dontInvert`, puis 480 en `invertFirst`.
  Mesuré sur PC avec des photos simulées : environ 90 ms dans le cas courant, environ 1,2 s quand il n'y a pas de QR. C'est 3 fois plus rapide
  que « 800 px attemptBoth d'abord ». Le bruit de la photo est le principal facteur d'échec et de lenteur, et la réduction de taille le lisse.
- Hébergement **`*.vercel.app`**. Pas de GitHub Pages ni de domaine perso (Let's Encrypt / ISRG X1 non reconnu par iOS 9).
  Attention : **vercel.com** lui-même est en Let's Encrypt, d'où l'alerte vue par l'utilisateur sur vercel.com/templates.
  Ça ne dit rien des sites en `*.vercel.app`.
- `.vercelignore` exclut `.local`, `.claude`, `tools` et `README.md` du déploiement.

## Statut
- [x] Audit
- [x] Développement : app, page de diagnostic `test.html`, autotest `tests/`, outils `tools/`
- [x] Vérifié localement : ES5 OK, 7/7 fixtures en Safari 9 simulé, UI testée dans le navigateur
- [ ] **Publication** : l'utilisateur a dit « pas encore » (repo public envisagé, GitHub : compte quentinperou).
      L'utilisateur veut tester GitHub Pages aussi : déployer sur les deux et comparer avec `test.html`.
- [ ] Tests sur l'iPad : `test.html` (certificat), `tests/` (vitesse réelle de l'A5), scan réel, mode app
