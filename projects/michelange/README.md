# Portfolio 3D de Michelange Matabaro

Portfolio d’architecture sous la forme d’une maquette urbaine interactive. L’entrée présente une couverture éditoriale, puis chaque bâtiment ouvre l’un des projets du portfolio 2026.

## Développement

```bash
npm install
npm run dev
```

La compilation statique s’effectue avec `npm run build`. Elle génère `dist/`, destinée au sous-dossier `docs/michelange/` du dépôt GitHub Pages.

## Contenu

- React, TypeScript, Three.js et React Three Fiber
- Navigation par clic et par clavier, caméra guidée et fiche projet
- Interface française, adaptation mobile, prise en compte de la préférence de mouvement réduit
- Visuels des projets exportés du portfolio 2026 fourni

La scène 3D est chargée après le choix « Commencer la visite » pour garder l’écran d’accueil léger.
