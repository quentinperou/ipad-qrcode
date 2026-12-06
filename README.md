# Scan QR pour vieil iPad (iOS 9)

Petit site statique qui lit les QR codes avec l'appareil photo d'un **iPad 2 sous iOS 9.3.5**
(Safari 9). On peut l'installer sur l'écran d'accueil pour qu'il se lance comme une app.

## Fonctionnement

- **Scan par photo** : Safari 9 ne donne pas accès au flux vidéo de la caméra (`getUserMedia` n'arrive
  qu'avec iOS 11). Le bouton ouvre donc l'appareil photo, puis la photo est décodée dans la page.
- **Installation** : iOS ne permet pas à un site de créer lui-même un raccourci. Le bouton
  « Ajouter à l'écran d'accueil » affiche un guide (Partager, puis Sur l'écran d'accueil).
  Le raccourci s'ouvre ensuite en plein écran, comme une app.
- Résultats reconnus : lien (bouton « Ouvrir »), e-mail, réseau Wi-Fi (affiche le nom et le mot de passe), texte.
- Historique des 30 derniers scans, stocké sur l'appareil (`localStorage`).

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
js/                 polyfills.js, jsQR.js, decoder.js, app.js
css/app.css
img/                icônes d'écran d'accueil
tools/              outils de dev (non déployés) : vérifications et génération des icônes
.local/             mémoire du projet (audit, décisions)
```

## Développer

Serveur local :

```
python -m http.server 8765
```

Puis ouvrez http://localhost:8765/. L'autotest est sur `/tests/`, et `/tests/?ancien=1` simule Safari 9
dans un navigateur récent.

Vérifications (syntaxe ES5, décodage avec Safari 9 simulé, contrôle du polyfill) :

```
cd tools
npm install
npm run check
```

## Hébergement

L'iPad 2 a un magasin de certificats de 2015 : il **ne reconnaît pas Let's Encrypt** (ISRG Root X1).

- ✅ **Vercel, sur l'adresse `*.vercel.app`** : son certificat remonte jusqu'à GlobalSign Root CA, une racine ancienne que l'iPad connaît.
- ✅ Netlify, sur l'adresse `*.netlify.app` (DigiCert Global Root G2), en solution de repli.
- ❌ GitHub Pages (`*.github.io`), un domaine personnalisé, ou `vercel.com` lui-même : ils utilisent Let's Encrypt.

À valider sur l'iPad : ouvrir `test.html` sur l'URL déployée.
