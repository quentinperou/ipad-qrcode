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
- [x] **Publié le 2026-12-06** :
  - Dépôt public : https://github.com/quentinperou/ipad-qrcode (branche `main`)
  - Vercel : **https://ipad-qrcode.vercel.app**, chaîne GTS → GlobalSign Root CA, OK en théorie pour iOS 9.
    Projet `ipad-qrcode` (<id projet>), équipe <id équipe>.
    ⚠️ **Vercel n'est PAS relié au dépôt** : le compte Vercel est lié à un autre compte GitHub (`repo_no_access`).
    Un push ne redéploie donc pas Vercel : il faut relancer `create_deployment` avec gitSource
    {github, org: quentinperou, repo: ipad-qrcode, ref: main} et target production,
    ou installer l'app GitHub de Vercel sur quentinperou.
    Les URL de déploiement de l'équipe (`*-<équipe>.vercel.app`) sont protégées
    (redirection 302 vers une connexion). Seul le domaine de production `ipad-qrcode.vercel.app` est public.
  - GitHub Pages : https://quentinperou.github.io/ipad-qrcode/ (Let's Encrypt / ISRG X1 : alerte attendue sur iOS 9).
    Redéployé automatiquement à chaque push.
- [ ] Tests sur l'iPad : `test.html` sur les deux adresses (certificat), `tests/` (vitesse réelle de l'A5), scan réel, mode app
