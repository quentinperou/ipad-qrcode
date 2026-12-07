# Scan QR pour vieil iPad (iOS 9)

Petit site statique qui lit les QR codes avec l'appareil photo d'un **iPad 2 sous iOS 9.3.5**
(Safari 9). On peut l'installer sur l'écran d'accueil pour qu'il se lance comme une app.

## Liens

| Page | Adresse |
|---|---|
| 📷 **Scanner** (l'application) | https://quentinperou.github.io/ipad-qrcode/ |
| 🩺 Diagnostic de l'appareil (certificat, fonctions, caméra) | https://quentinperou.github.io/ipad-qrcode/test.html |
| ✅ Autotest du décodeur (vitesse réelle sur l'appareil) | https://quentinperou.github.io/ipad-qrcode/tests/ |

## Fonctionnement

- **Scan par photo** : Safari 9 ne donne pas accès au flux vidéo de la caméra (`getUserMedia` n'arrive
  qu'avec iOS 11). Le bouton ouvre donc l'appareil photo, puis la photo est décodée dans la page.
- **Installation** : iOS ne permet pas à un site de créer lui-même un raccourci. Le bouton
  « Ajouter à l'écran d'accueil » affiche un guide (Partager, puis Sur l'écran d'accueil).
  Le raccourci s'ouvre ensuite en plein écran, comme une app.
- Résultats reconnus : lien (bouton « Ouvrir »), e-mail, réseau Wi-Fi (affiche le nom et le mot de passe), texte.
- Historique des 30 derniers scans, stocké sur l'appareil (`localStorage`).
- **Français / anglais** : la langue suit celle du navigateur. Le sélecteur FR | EN du bandeau permet de la changer,
  et le choix est mémorisé. Tous les textes sont dans `js/i18n.js`.
- **Hors connexion** (depuis la v1.1) : il faut ouvrir le site une fois avec Internet. Ensuite, le scan, l'historique et
  l'autotest marchent sans réseau. Le site utilise l'**AppCache** (`offline.appcache`), seule technique hors ligne
  d'iOS 5 et iOS 9. Les navigateurs récents l'ignorent et utilisent le site en ligne.

## Technique

- HTML, CSS et **JavaScript ES5** : aucune compilation. Les fichiers sont servis tels quels.
- [jsQR 1.4.0](https://github.com/cozmo/jsQR) (Apache-2.0) + `js/polyfills.js`, **obligatoire** :
  sans lui, jsQR plante sur Safari 9 avec `Uint8ClampedArray.from is not a function`.
- `js/decoder.js` enchaîne plusieurs essais, du moins cher au plus cher (480 px, 800 px, 320 px,
  puis QR inversé), pour rester supportable sur la puce A5 de l'iPad 2.

```
index.html          l'application
test.html           diagnostic de l'appareil (certificat HTTPS, fonctions disponibles, caméra)
tests/index.html    autotest du décodeur sur des images de test (à ouvrir aussi sur l'iPad)
js/                 offline.js, standalone.js, i18n.js, polyfills.js, jsQR.js, decoder.js, app.js
offline.appcache    liste des fichiers gardés hors connexion (généré, ne pas éditer)
css/app.css
img/                icônes d'écran d'accueil
tools/              outils de dev : vérifications et génération des icônes
.local/             mémoire du projet (audit, décisions)
```

## Développer

Serveur local :

```
python -m http.server 8765
```

Puis ouvrez http://localhost:8765/. L'autotest est sur `/tests/`, et `/tests/?ancien=1` simule Safari 9
dans un navigateur récent.

Vérifications (syntaxe ES5, décodage avec Safari 9 simulé, contrôle du polyfill, manifeste à jour) :

```
cd tools
npm install
npm run check
```

**Après toute modification du site**, régénérez le manifeste hors connexion, sinon les iPad ne verront pas
la nouvelle version :

```
node tools/make-manifest.js
```

## Hébergement

**GitHub Pages**, depuis la branche `main` (racine du dépôt), redéployé automatiquement à chaque push :
https://quentinperou.github.io/ipad-qrcode/

Testé le 2026-12-06 sur l'iPad 2 (iOS 9.3.5) : le site fonctionne en HTTPS sur `*.github.io`.
Le fichier `.nojekyll` fait servir les fichiers tels quels, sans passer par Jekyll.
