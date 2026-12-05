# Les Brumes d'Aurelle

Prototype d'un jeu Pokémon narratif jouable dans le navigateur : prologue et chapitres 1 à 7 : l'histoire complète (3 fins) et deux chapitres après la fin de la région d'Aurelle.

## Jouer

Ouvre `index.html` dans un navigateur (double-clic suffit), ou active GitHub Pages sur ce dépôt.

- Choix qui changent l'histoire, sac de 8 emplacements, événements aléatoires
- Combats au tour par tour, capture, niveaux
- Côté voyou : vol, racket, et Pokémon volés (affinité propre, désobéissance, le starter n'oublie pas)
- Sauvegarde automatique dans le navigateur, 3 emplacements manuels, code d'export
- Français ou anglais (*The Mists of Aurelle*) : choix sur l'écran titre, ou lien direct `?lang=en`

## Traduction anglaise

Le jeu s'écrit en français dans `index.html`. L'anglais est dans `tools/i18n/en.json` (texte source exact → traduction), avec les noms officiels dans `names.json`.
Après une modification du texte français, lance `npm install --prefix tools/i18n` une fois, puis `npm run build --prefix tools/i18n` :
le dictionnaire est réinjecté dans `index.html` et `tools/i18n/missing.txt` liste les phrases à traduire. Une phrase non traduite s'affiche en français, rien ne casse.

Projet de fan non commercial. Pokémon appartient à Nintendo, Game Freak et The Pokémon Company.
