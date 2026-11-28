# Archives de l'ancien projet

Ce dossier conserve les décisions, contrats et mesures des projets Godot abandonnés. Depuis le 27 novembre 2026, le projet est repris de zéro sous Unreal Engine 5.8 ([décision](../reboot-unreal.md)).

Le code correspondant a été retiré du dépôt le 28 novembre 2026 ; il reste consultable dans le tag Git `archive-godot` (`git checkout archive-godot`).

Ces documents servent uniquement à comprendre l'historique. Ils ne définissent ni le périmètre actuel, ni l'architecture, ni les critères de fermeture des tickets U1 à U7.

## Contenu

### `godot/` — reboot Terrain3D (21 au 27 novembre 2026)

- `reboot-terrain3d.md` : décision de reconstruire autour de Terrain3D et porte #62 ;
- `roadmap-terrain3d.md`, `technologies-terrain3d.md`, `installation-godot.md` : feuille de route #62 à #68, architecture et installation du socle Godot `Projet/` ;
- `cheval-jouable.md`, `cheval-sahara-iteration-2.md`, `cheval-sahara-iteration-3.md` : cheval original préparé par Blender et intégré à Godot (#106) ;
- `validation-multi-os.md` : pipeline `Projet/valider.ps1` sous Windows, macOS et Linux (#99) ;
- `evaluation-stylized-nature-megakit.md`, `evaluation-ultimate-stylized-nature.md` : sélection et mesures des packs Nature de Quaternius dans Godot (#76, #77). Les choix de modèles restent une base de travail pour U6 ; les mesures ne valent rien sous Unreal ;
- `credits-godot.md` : crédits des ressources livrées avec le jeu Godot.

### Premier projet Godot (`Game/`, jusqu'au 21 novembre 2026)

- `roadmap-mvp-legacy.md` : ancienne roadmap des MVP 0 à 17 ;
- `contrats-mvp-*.md` : contrats techniques des anciens MVP ;
- `medina-generation.md` : ancien générateur et format de Tunis ;
- `performance-intel-arc-legacy.md` : mesures de l'ancien désert ;
- `remarques-mvp-2.md`, `reste-a-faire-*.md` : analyses et travaux restants abandonnés.

Une information archivée ne peut être réintroduite qu'après une décision explicite et une validation dans le projet Unreal.
