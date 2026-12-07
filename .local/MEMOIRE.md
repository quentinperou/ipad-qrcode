# Mémoire du projet ipad-qrcode

Fichier tenu par Claude : décisions et faits à relire en début de session.

## Contexte
- Objectif : site web qui lit des QR codes avec la caméra d'un **iPad 2 sous iOS 9.3.5 (Safari 9)**,
  et un bouton qui aide à l'installer sur l'écran d'accueil pour qu'il se lance comme une app.
- Code et hébergement sur GitHub : dépôt public https://github.com/quentinperou/ipad-qrcode (branche `main`),
  site sur **GitHub Pages** : https://quentinperou.github.io/ipad-qrcode/ (redéployé à chaque push).
- Audit complet : voir `AUDIT.md`. Documentation utilisateur : `README.md`.

## Décisions
- Scan **par photo** (`input type=file capture`) : getUserMedia est absent avant iOS 11.
- Le champ fichier est posé, **transparent, par-dessus le bouton**, au lieu d'utiliser un `<label>` :
  les labels ne sont pas toujours cliquables sur les vieux iOS.
- Bouton « Installer » = **guide visuel**, car iOS ne permet pas de créer le raccourci par script.
  La flèche pointe en haut à droite sur iPad (`.overlay-ipad .arrow { right: 96px }`), position à valider sur l'appareil.
- **Icône d'écran d'accueil** : avec des `apple-touch-icon` en fichiers (img/*.png), l'iPad affichait une **capture d'écran**
  à la place de l'icône (constaté le 2026-12-06, alors que les PNG étaient valides et servis en 200).
  Correctif : icônes **intégrées en data URI** dans `index.html` (apple-touch-icon 76/120/152/180, plus precomposed),
  entre les marqueurs `ICONS:START/END`, régénérées par `node tools/make-icons.js`.
  **Confirmé par l'utilisateur sur l'iPad (2026-12-06) : l'icône s'affiche.** Ne pas revenir aux icônes en fichiers.
- **Pas d'emoji ni de symboles graphiques** (✅ 🩺 📷 ✔ ＋ ⚠…) dans le site : ils s'affichent mal sur les iPad 1 et 2
  (demande de l'utilisateur, 2026-12-06). Utiliser du texte simple, ou du SVG inline pour une icône.
  `tools/check.js` échoue s'il trouve un emoji dans les fichiers du site. Affichage confirmé OK sur les iPad (2026-12-06).
- L'utilisateur a aussi un **iPad 1** (iOS 5.1.1 max). Il n'a **pas de caméra**, et iOS 5 ne permet pas l'envoi de fichiers dans Safari :
  le scan y est impossible. Le site doit juste s'y afficher correctement.
- **Site bilingue FR / EN (2026-12-06)** : `js/i18n.js` contient tous les textes des 3 pages (app, test.html, tests/).
  Langue = choix mémorisé (`localStorage` `scanqr.lang`), sinon celle du navigateur (fr-* donne FR, tout le reste EN).
  Sélecteur FR | EN dans le bandeau de l'app, et en haut de test.html et tests/. Le changement est immédiat, sauf sur l'autotest qui se recharge.
  Dans le HTML : `data-i18n`, `data-i18n-html`, `data-i18n-alt`, `data-i18n-aria`. En JS : `I18N.t('cle', {var})`.
  **Le dépôt (README, mémoire, commentaires, commits) reste en français.**
  Confirmé sur l'iPad après la recréation du dépôt (2026-12-06).
- **Mode app : liens internes** (2026-12-06). En plein écran (lancé depuis l'icône), iOS ouvre tout `<a href>` dans Safari,
  même vers le même site : l'utilisateur sortait de l'app en allant au diagnostic ou à l'autotest.
  `js/standalone.js`, inclus dans les 3 pages, intercepte en mode app les clics sur les liens internes et navigue via `location.href`.
  Ne touche pas aux liens `target="_blank"` (« Ouvrir le lien » d'un QR doit ouvrir Safari), externes, `mailto:`, `#`.
  test.html et tests/ ont aussi `apple-mobile-web-app-capable`. À confirmer sur l'iPad.
- **Tag `v1.0`** (2026-12-07) : la version en ligne juste avant le mode hors connexion, à la demande de l'utilisateur.
- **Hors connexion via AppCache** (2026-12-07, v1.1) : `offline.appcache`, généré par `node tools/make-manifest.js`.
  Il liste les 3 pages (avec les URL de navigation `./`, `tests/`, `tests/?ancien=1`…), leurs ressources lues dans
  les balises, et les images de l'autotest. La ligne `# version` est une empreinte des fichiers.
  **Régénérer après chaque modification du site** ; `tools/check.js` échoue si le manifeste n'est pas à jour.
  Les `?v=N` ont été retirés des URL : l'AppCache compare les URL exactes, et ils créaient des doublons.
  `js/offline.js` : sur `updateready`, appelle `swapCache` puis recharge, sauf si un scan est en cours ou un résultat affiché.
  Limites : il faut une première visite en ligne ; après une mise à jour, l'ancienne version s'affiche encore une fois.
  GitHub Pages met en cache 10 min (max-age=600), donc une mise à jour peut mettre jusqu'à 10 min à être vue.
  **Confirmé sur l'iPad (2026-12-07) : l'app fonctionne hors connexion.** Pages sert bien le manifeste en `text/cache-manifest`.
- **ES5 pur, sans build**. jsQR 1.4.0 + `js/polyfills.js` (typed arrays). Le polyfill est **indispensable** :
  sans lui, jsQR plante (`Uint8ClampedArray.from is not a function`), vérifié par `tools/check.js`.
- **Bug jsQR 1.4.0** : `inversionAttempts: "onlyInvert"` plante (l'image inversée n'est jamais calculée).
  Il faut utiliser `"invertFirst"`.
- Stratégie de décodage (`js/decoder.js`) : 480 px puis 800 puis 320 en `dontInvert`, puis 480 en `invertFirst`.
  Mesuré sur PC avec des photos simulées : environ 90 ms dans le cas courant, environ 1,2 s quand il n'y a pas de QR. C'est 3 fois plus rapide
  que « 800 px attemptBoth d'abord ». Le bruit de la photo est le principal facteur d'échec et de lenteur, et la réduction de taille le lisse.
- **Hébergement : GitHub Pages (décision du 2026-12-06).** L'utilisateur a testé sur l'iPad : `*.github.io` fonctionne.
  L'hypothèse de l'audit (« Let's Encrypt refusé par iOS 9 ») était donc **fausse en pratique**.
  Vercel est abandonné : `vercel.json` et `.vercelignore` ont été supprimés du dépôt.
  Sur Pages, tout le dépôt est servi (`.nojekyll`), y compris `.local/` et `tools/`. C'est accepté, le dépôt est public de toute façon.
- **Ne pas utiliser le compte Vercel connecté à Claude** pour ce projet : l'utilisateur a précisé que ce n'est pas le bon compte.
  Un projet Vercel `ipad-qrcode` y avait été créé par erreur ; il est **en pause** depuis le 2026-12-06 et ne sert plus rien.
  Sa suppression définitive reste à faire par l'utilisateur dans le tableau de bord Vercel.
- **Dépôt public : aucune donnée personnelle ni identifiant de compte** (nom de compte, ids d'équipe/projet, e-mail,
  infos de l'appareil). Ces informations restent hors du dépôt, dans la mémoire privée de Claude.
  L'historique a été réécrit le 2026-12-06 pour en retirer les identifiants Vercel, puis le dépôt GitHub a été
  **supprimé et recréé** sous le même nom pour effacer les anciens commits et l'historique des déploiements.
  Pages a été réactivé à la même adresse. Le token `gh` a maintenant le droit `delete_repo`.

## Statut
- [x] Audit
- [x] Développement : app, page de diagnostic `test.html`, autotest `tests/`, outils `tools/`
- [x] Vérifié localement : ES5 OK, 7/7 fixtures en Safari 9 simulé, UI testée dans le navigateur
- [x] Publié sur GitHub Pages, **qui fonctionne sur l'iPad** (test utilisateur du 2026-12-06)
- [ ] Sur l'iPad : résultat de `tests/` (vitesse réelle de l'A5), scan réel avec la caméra, mode app (écran d'accueil), position de la flèche
