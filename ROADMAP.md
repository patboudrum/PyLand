# Feuille de route détaillée – PyLand

Ce fichier détaille, étape par étape, ce qui est fait et ce qui vient. Il complète la feuille de route du [cahier des charges](docs/cahier-des-charges.md), qui reste la référence : en cas de désaccord, c'est le cahier des charges qui l'emporte.

**Légende** : ✅ terminé · 🔄 en cours · ⬜ à faire · ❓ à décider

**Fonctionnement** : une étape = un module. Chaque sous-étape se termine par des tests, un commit, puis un arrêt pour que Patrick teste avant de continuer. Ce fichier est mis à jour à la fin de chaque sous-étape.

> Le détail est précis pour l'étape en cours et la suivante, puis de plus en plus approximatif. Les sous-étapes lointaines sont des **propositions** à réviser quand leur tour viendra.

## Vue d'ensemble

| Version | Objectif | État |
| --- | --- | --- |
| **1** | IDE de base + leçons avec correction automatique | 🔄 étapes 1 à 4 sur 8 terminées (4D à valider par Patrick) |
| 2 | Exécution pas à pas, interface qui se dévoile, projets guidés, ludification | ⬜ |
| 3 | Concepteur d'interface Tkinter | ⬜ |
| 4 | Concepteur d'interface PySide6 | ⬜ |
| Plus tard | Tuteur IA, mode enseignant, pip, version web | ⬜ |

---

## Version 1 : IDE de base et leçons

### ✅ Étape 1 : application Electron vide avec Monaco et détection de Python

- ✅ **1A** Squelette Electron + React + TypeScript (electron-vite), fenêtre sécurisée (`sandbox`, `contextIsolation`)
- ✅ **1B** Éditeur Monaco en Python, chargé en local (fonctionne hors ligne)
- ✅ **1C** Détection de Python (≥ 3.13, Tkinter vérifié), pastille de version, guide d'installation par système avec bouton « Revérifier », 14 tests

### ✅ Étape 2 : exécuter du code (bouton Exécuter, console, `input()`, bouton Arrêter)

*Terminée (reste la validation à la main de 2D).* L'élève écrit du code, clique sur Exécuter et voit le résultat.

- ✅ **2A** Lancer un programme Python dans un processus séparé
  - Le code de l'éditeur est écrit dans un fichier temporaire (supprimé à la fin), puis lancé avec l'exécutable du Python détecté, en mode sans tampon pour que la sortie arrive en direct
  - La sortie standard et les erreurs reviennent à l'interface par IPC, avec le code de sortie
  - Un seul programme à la fois ; le programme est arrêté si PyLand se ferme
  - 10 tests avec un vrai Python (sortie, erreurs, accents, direct, `input()` sans saisie, arrêt, nettoyage, Python introuvable)
  - Interface **provisoire** : un bouton Exécuter et une zone de texte brute, pour pouvoir tester. La vraie console remplace tout cela en 2B
- ✅ **2B** Console de sortie et boutons Exécuter / Arrêter (remplace la zone provisoire de 2A)
  - Panneau de console sous l'éditeur : sortie normale et erreurs (en rouge), défilement automatique (qui s'interrompt si l'élève remonte relire), bouton Effacer, message de fin (« Programme terminé / arrêté », code de sortie seulement en cas d'erreur)
  - Bouton Exécuter qui devient Arrêter pendant l'exécution, raccourci F5 (lance ou arrête)
  - Arrêt fiable : tout l'arbre de processus est arrêté (`taskkill /T /F` sous Windows, groupe de processus ailleurs), l'événement de fin indique `stopped`
  - 3 nouveaux tests avec un vrai Python (`stopped`, programme qui se termine seul, sous-processus bien arrêté) ; 26 tests au total
  - Interface à valider à la main (couleurs, F5, défilement) : non testable automatiquement
- ✅ **2C** Saisie avec `input()`
  - L'entrée du programme est un tuyau ouvert (`RunHandle.write`) ; canal IPC `python:input`, `window.api.sendInput()`
  - Champ de saisie en bas de la console, actif seulement pendant l'exécution, qui prend le focus au lancement ; Entrée envoie la réponse
  - La réponse est répétée (« écho ») dans la console en bleu, car le programme ne la renvoie pas
  - 4 tests avec un vrai Python (réponse reçue, trois questions à la suite avec accents, `input()` sans réponse arrêtable, écriture après la fin sans plantage) ; 29 tests au total
  - Choix : champ en bas de la console (et non intégré au texte) ; pas de Ctrl+D pour la v1
  - Interface à valider à la main (focus, écho, couleur)
- ✅ **2D** Fenêtres graphiques et cas limites
  - Fins de ligne : `\r\n` (Windows) ramenés à `\n` dans la sortie et les erreurs, même quand les deux caractères arrivent dans des morceaux différents (`src/shared/newlines.ts`)
  - Fenêtres Tkinter : vérifié avec un vrai Python qu'une fenêtre s'ouvre réellement (visible à l'écran, malgré l'option `windowsHide`), qu'Arrêter interrompt le programme et que le processus qui la porte disparaît, et qu'une fermeture normale termine le programme avec le code 0
  - Sortie volumineuse : la sortie est regroupée côté processus principal (un envoi toutes les 30 ms au lieu d'un par `print`), les morceaux de même flux sont fusionnés dans l'interface, et la console garde au plus 200 000 caractères (le début est supprimé, avec un message). Test : 200 000 lignes sans perte ; un programme qui affiche sans fin reste arrêtable
  - Accents dans les messages d'erreur et code de sortie (`sys.exit(3)`) vérifiés
  - 28 nouveaux tests ; 57 au total. Interface à valider à la main : fenêtre Tkinter ouverte depuis l'application, `while True: print("x")` puis Arrêter, message de troncature

**Fin d'étape** : un élève peut écrire `name = input()` + `print(...)`, lancer, répondre, arrêter une boucle infinie, et ouvrir une fenêtre Tkinter.

### ✅ Étape 3 : ouverture et enregistrement de fichiers

Plan validé : un seul document à la fois (pas d'onglets) ; Exécuter sur un fichier nommé l'enregistre automatiquement avant de le lancer (3C) ; boîtes de dialogue ouvertes dans `Documents\PyLand` (créé au besoin).

- ✅ **3A** Ouvrir un fichier `.py` et enregistrer
  - Le renderer ne fournit jamais de chemin : le processus principal ouvre les boîtes de dialogue et retient le fichier courant (`src/main/files/fileService.ts`, indépendant d'Electron, dialogues injectables). Canaux IPC `file:open` et `file:save`, `window.api.openFile()` / `saveFile(code)`
  - Enregistrer demande l'emplacement la première fois (`.py` ajouté si absent), puis réécrit au même endroit sans redemander
  - UTF-8 : BOM retiré à la lecture, écriture sans BOM ; fichier non UTF-8 ou de plus de 1 Mo refusé avec un message clair ; erreurs système (fichier disparu, droits, disque plein, fichier occupé) traduites en français
  - Interface : boutons Ouvrir / Enregistrer dans l'en-tête, raccourcis Ctrl+O / Ctrl+S, bandeau rouge pour les erreurs, un seul dialogue à la fois (hook `useFiles`)
  - 16 nouveaux tests (vrais fichiers dans un dossier temporaire, dialogues simulés) ; 73 au total
  - Interface à valider à la main : boîtes de dialogue, Ctrl+O / Ctrl+S, ouvrir un fichier accentué, enregistrer deux fois de suite (une seule boîte de dialogue), annuler. Le nom du fichier n'est pas encore affiché : c'est 3B
- ✅ **3B** Nouveau fichier, Enregistrer sous, nom affiché, indicateur « modifié », confirmation avant de perdre des changements
  - Le hook `useDocument` remplace `useFiles` : il possède le contenu, le nom et le dernier contenu enregistré. « Modifié » = contenu différent du dernier enregistrement (revenir au même texte avec Ctrl+Z n'est plus une modification). Fonctions pures dans `src/shared/document.ts`
  - En-tête : nom du fichier (ou « Sans titre ») suivi d'un « ● » ambre quand il est modifié ; le titre de la fenêtre suit (`● jeu.py — PyLand`)
  - Boutons Nouveau / Ouvrir / Enregistrer / Enregistrer sous… ; raccourcis Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Maj+S
  - Nouveau et Ouvrir demandent d'abord « Enregistrer les modifications de « nom » ? » (boîte de dialogue du système : Enregistrer / Ne pas enregistrer / Annuler) quand le document est modifié ; annuler une étape (y compris la boîte « Enregistrer sous ») annule toute l'action
  - Fermeture de la fenêtre : l'interface signale l'état « modifié » (`window:set-dirty`) ; `closeGuard` (`src/main/files/closeGuard.ts`) retarde alors la fermeture et demande à l'interface de poser la question (`window:close-requested`, puis `window:close-confirmed`)
  - Nouveau document = éditeur vide. Chaque nouveau document ou fichier ouvert crée un nouveau texte Monaco (propriété `path`) : Ctrl+Z ne ramène pas le contenu du fichier précédent
  - 13 nouveaux tests (Enregistrer sous, Nouveau, titre/état modifié, logique de fermeture) ; 86 au total
  - Interface à valider à la main : voir la liste de test donnée avec la sous-étape
- ✅ **3C** Exécuter le fichier enregistré à sa vraie place
  - Document avec un fichier : Exécuter (bouton ou F5) l'**enregistre d'abord automatiquement**, puis lance ce fichier avec son dossier comme dossier courant. Les chemins relatifs (`open("notes.txt")`) et les `import` entre fichiers du même dossier fonctionnent
  - Document sans nom (et, plus tard, code de départ des leçons) : comportement inchangé, fichier temporaire supprimé après l'exécution
  - Si l'enregistrement échoue (disque plein, fichier occupé...), rien n'est lancé et le message s'affiche dans la console. Le « ● » disparaît après le lancement (le fichier est à jour)
  - Logique de choix dans `src/main/python/runTarget.ts` (indépendante d'Electron) ; `startRun` accepte `{ filePath }` (fichier jamais modifié ni supprimé) ou `{ code, baseDir }` (temporaire)
  - `PYTHONDONTWRITEBYTECODE=1` : pas de dossier `__pycache__` dans le dossier de l'élève
  - 11 nouveaux tests (4 sur le choix du fichier, 7 avec un vrai Python : dossier courant et `__file__`, `import` entre fichiers, lecture d'un fichier voisin, aucun `__pycache__`, erreurs avec le vrai nom de fichier, arrêt, temporaire inchangé) ; 97 au total
  - Point à garder pour l'étape 6 : un fichier de l'élève nommé comme un module standard (`random.py`, `turtle.py`...) masque ce module, d'où des erreurs déroutantes ; prévoir une explication dédiée
  - Interface à valider à la main : voir la liste de test donnée avec la sous-étape
- ✅ **3D** Autocomplétion avec Pyright (plan validé le 18 décembre 2026 ; essai de faisabilité : serveur lancé avec le Node d'Electron en ~120 ms, première suggestion ~350 ms, suivantes de 1 à 30 ms)
  - ✅ **3D-1 + 3D-2** Service Pyright et suggestions dans l'éditeur
    - Processus principal : `src/main/language/pyrightService.ts` lance `langserver.index.js` avec `process.execPath` + `ELECTRON_RUN_AS_NODE=1` (l'élève n'a pas besoin de Node), JSON-RPC via `vscode-languageserver-protocol`. Indépendant d'Electron, testé avec le vrai Pyright et le vrai Python
    - Chaque requête (`lang:complete`) transporte le texte complet et la position : pas d'état à synchroniser. Le renderer ne donne jamais de chemin ; le processus principal utilise le fichier courant, ou un chemin fictif `Documents\PyLand\__sans_titre__.py` (jamais écrit) pour un document sans nom
    - `import` entre fichiers : le dossier du document est donné à Pyright en chemin de recherche (`extraPaths`) ; le serveur est relancé quand le dossier change (le dossier de travail de Pyright reste petit, car il le parcourt). Réglages imbriqués dans la section `python` (Pyright ne demande que `python` et `pyright`)
    - Pas de vérification de types (`typeCheckingMode: off`), pas de suggestions d'`import` automatiques. Noms commençant par `_` cachés tant que l'élève ne tape pas `_`. 200 suggestions au plus
    - Robustesse : délai de 3 s par requête (liste vide), serveur bloqué relancé après 3 délais d'affilée, relance automatique après un arrêt, pause de 30 s après 3 arrêts en 30 s, serveur arrêté à la fermeture de PyLand, démarrage anticipé (`warmUp`) au lancement
    - Pont Monaco : `src/renderer/src/python-language.ts` + conversions pures `languageBridge.ts`. Fenêtre de suggestions automatique en tapant et après `.`, Ctrl+Espace aussi ; suggestions « mots du document » désactivées
    - 35 nouveaux tests ; 132 au total. Vérifié aussi : dans l'application lancée en développement, le serveur Pyright démarre (processus Electron en mode Node) et disparaît avec l'application
    - Interface à valider à la main : voir la liste de test donnée avec la sous-étape
  - ✅ **3D-3** Survol, aide à la signature et détail des suggestions
    - Survol : info-bulle sur un nom (type ou signature, et description tirée de la docstring, y compris pour les fonctions de l'élève importées d'un fichier voisin). Canal `lang:hover`
    - Aide à la signature : en tapant `(` ou `,`, les paramètres de la fonction s'affichent avec le paramètre en cours en évidence ; `)` la rafraîchit. Canal `lang:signature`. Le paramètre actif est celui de la signature (celui de l'ensemble, envoyé par Pyright, n'a pas de sens)
    - Détail des suggestions : le type et l'explication de la suggestion sélectionnée dans la liste sont demandés à ce moment seulement (`lang:resolve`, par numéro de suggestion ; le service garde la dernière liste). Un seul traitement commun (`request`) pour les trois requêtes : délai, relance, synchronisation du texte
    - 13 nouveaux tests (survol d'un module et d'une fonction de l'élève, zone survolée, rien sur un espace vide, signature de `print(`, avancement du paramètre actif, rien hors d'un appel, détail d'une suggestion, numéros inconnus, conversions Monaco) ; 148 au total
    - À décider plus tard (cahier des charges, principe 3) : Pyright affiche des types qui déroutent un débutant (`Unknown`, `(function) def`, `str | None`) et en anglais. Pistes : simplifier ou traduire ces textes ; pas fait ici
    - Interface à valider à la main : voir la liste de test donnée avec la sous-étape
  - ✅ **3D-4** Emballage de Pyright dans l'application installée
    - `node_modules/pyright/**` ajouté à `asarUnpack` (`electron-builder.yml`) : Pyright (24 Mo décompressé) est placé dans `resources/app.asar.unpacked`, à côté de l'archive ; `toUnpackedPath` y redirige le chemin du serveur
    - Vérifié avec `npm run build:unpack` (environ 20 s) : l'application empaquetée (`dist/win-unpacked/PyLand.exe`) lance bien `...\app.asar.unpacked\node_modules\pyright\langserver.index.js` avec son propre exécutable, et le serveur disparaît à la fermeture. Une vraie session de complétion, survol et signature avec l'exécutable empaqueté donne les mêmes résultats et les mêmes temps qu'en développement (initialisation ~115 ms, première suggestion ~340 ms)
    - Non vérifié : l'installateur lui-même (`npm run build:win`, étape « Avant de passer à la version 2 »), une machine sans l'environnement de développement, et l'affichage des suggestions dans la fenêtre empaquetée

### ✅ Étape 4 : panneau de leçon qui lit le dossier des leçons

Plan validé le 19 décembre 2026. Choix : `lecons/` à la racine du dépôt (copié dans les ressources de l'application par `extraResources`, en 4D) ; paquet `yaml` pour lire les fichiers de leçon ; `react-markdown` pour afficher le texte (jamais de HTML brut, images ignorées) ; mode **Apprendre** au démarrage ; panneau de largeur fixe (~400 px) ; `solution.py`, `tests.py` et le texte des indices ne sont jamais envoyés à l'interface avant leur étape.

- ✅ **4A** Lecteur de leçons (`src/main/lessons/`, indépendant d'Electron)
  - `lessonReader.ts` parcourt `lecons/` (relu à chaque demande : une leçon modifiée apparaît sans relancer PyLand) ; `lessonParsing.ts` (fonctions pures) valide les fichiers ; types dans `src/shared/lessons.ts`
  - Canaux IPC `lessons:list` (chapitres, leçons, problèmes) et `lessons:get` (une leçon par identifiant) ; `window.api.listLessons()` / `getLesson(id)`
  - Formats : `chapitre.yaml` = `titre` + `description` facultative ; `indices.md` = trois sections `# Indice 1`, `# Indice 2`, `# Indice 3` ; `meta.yaml` exige `titre` et `criteres` (durée, `debloque`, `lecons_liees_erreurs` facultatifs)
  - Contrôles : champs obligatoires, YAML valide (ligne indiquée), UTF-8, 1 Mo au plus, trois indices non vides, chaque critère a sa fonction `test_...` dans `tests.py`, `tests.py` et `solution.py` présents. Les messages sont en français et nomment le fichier. Une leçon ou un chapitre mal formé est écarté et signalé, sans gêner les autres ; une leçon liée aux erreurs inexistante donne seulement un avertissement
  - Ordre par numéro de dossier (`02-` avant `10-`). Dossiers mal nommés ignorés avec avertissement
  - Sécurité : l'identifiant reçu n'est jamais transformé en chemin ; il est cherché parmi les leçons trouvées (essais `../`, `\`, chemins absolus refusés, testés)
  - 38 nouveaux tests (vrais fichiers dans un dossier temporaire) ; 186 au total. Pas d'interface à valider à la main : rien ne s'affiche avant 4B
- ✅ **4B** Panneau de leçon (à valider à la main)
  - Colonne de 400 px à gauche de l'éditeur. Deux vues : la **liste** des chapitres et leçons (durée affichée, leçon en cours encadrée, bouton ↻ pour relire le dossier) et la **leçon** (chapitre, titre, durée, texte Markdown, critères « À réussir » non cochés, bouton « ‹ Toutes les leçons »)
  - Choisir une leçon charge `depart.py` dans l'éditeur comme **nouveau document sans fichier** (`useDocument().startFromText` : « Enregistrer ? » si le document est modifié, fichier courant oublié pour qu'Exécuter et Enregistrer ne touchent pas l'ancien fichier). La leçon n'est « en cours » qu'une fois son code réellement chargé : si l'élève annule, rien ne change. Recliquer la leçon en cours ne remet pas le code de départ
  - Texte de leçon affiché par `react-markdown` (`LessonMarkdown.tsx`) : HTML brut ignoré, liens non cliquables (un clic ne doit jamais faire quitter la page de PyLand), images ignorées. Le titre vient de `meta.yaml` : `lecon.md` ne doit donc pas commencer par un titre `#`
  - Problèmes de leçons : section repliée « Problèmes dans les leçons (2 erreurs, 1 avertissement) » en bas de la liste ; erreur d'ouverture en rouge en haut
  - Contenu **provisoire** pour pouvoir tester : `lecons/01-premiers-pas/` (2 leçons, `tests.py` en brouillon). 4D les remplace par la vraie leçon d'essai
  - Nouveaux tests : 6 (affichage du Markdown dont HTML, script, liens `javascript:`, images ; durées ; résumé des problèmes) + 2 (le dossier `lecons/` du dépôt est valide) ; 194 au total
  - À valider à la main : voir la liste de test donnée avec la sous-étape
- ✅ **4C** Deux modes **Apprendre** / **Créer** (à valider à la main)
  - Sélecteur à deux boutons dans l'en-tête, à droite du nom « PyLand ». Apprendre (mode au démarrage) : panneau de leçon visible. Créer : panneau masqué, l'éditeur et la console prennent toute la largeur (Monaco se redimensionne seul)
  - Changer de mode ne touche ni au document, ni au code, ni à la leçon en cours : le panneau est seulement masqué (il reste monté), donc en revenant en Apprendre on retrouve la même vue (même leçon, même position dans la liste)
  - Logique dans `src/shared/mode.ts` (`AppMode`, `DEFAULT_MODE`, `showsLessonPanel`) ; composant `ModeSwitch`. Le mode n'est pas mémorisé d'un lancement à l'autre (prévu avec l'étape 7C)
  - 3 nouveaux tests ; 197 au total
  - À valider à la main : démarrage en Apprendre ; passer en Créer masque le panneau et élargit l'éditeur ; revenir en Apprendre retrouve la leçon ouverte et le code tapé ; Exécuter, F5 et les raccourcis de fichiers fonctionnent dans les deux modes
- ✅ **4D** Leçons d'essai complètes et emballage (à valider à la main)
  - Le contenu provisoire de 4B devient `lecons/01-bases/` (chapitre « Les bases ») : `01-premier-print` et `02-plusieurs-lignes`, avec tous les fichiers du format, `debloque: []` et un `lecons_liees_erreurs` (`SyntaxError` → leçon 1) qui exerce la vérification des liens
  - Contrôle avec un vrai pytest 9 (environnement jetable hors du dépôt, mini-harnais maison) : pour chaque leçon, `solution.py` réussit tous les tests et `depart.py` en échoue. **Pas encore automatisé** : ce sera le contrôle 8C, une fois la mécanique de l'étape 5 en place. Les `tests.py` restent des brouillons (fixture `output`, à fixer en 5B)
  - `electron-builder.yml` : `extraResources` copie `lecons/` dans `resources/lecons`, à côté de l'application (les leçons restent de simples fichiers)
  - Vérifié sur l'application **empaquetée** (`npm run build:unpack`, `dist/win-unpacked/PyLand.exe` pilotée par le port de débogage) : `listLessons()` renvoie 1 chapitre, 2 leçons, aucun problème ; `getLesson` renvoie le contenu sans `solution`, `tests` ni texte des indices ; un identifiant `../../x` est refusé ; cliquer la leçon 2 affiche texte et critères (capture d'écran vérifiée : panneau, éditeur, console, sélecteur de mode)
  - Non vérifié : l'installateur lui-même (`npm run build:win`), une machine sans l'environnement de développement

### ⬜ Étape 5 : bouton Vérifier et correction avec pytest

- ⬜ **5A** Environnement virtuel géré par PyLand (décidé)
  - Création au premier besoin avec `python -m venv` dans le dossier de données de l'application, puis installation de pytest
  - Premier lancement : l'installation demande internet. Pour garder l'application utilisable hors ligne, prévoir d'embarquer les fichiers d'installation de pytest (wheels) avec PyLand
  - Linux : `venv` demande parfois un paquet en plus (`python3-venv` sur Ubuntu/Debian) : l'ajouter au guide d'installation et détecter le cas
  - Message clair en français si la création échoue, et possibilité de réessayer
- ⬜ **5B** Lancer `tests.py` sur le code de l'élève avec le Python de cet environnement, dans un processus séparé, avec limite de temps (boucle infinie = échec propre, pas de blocage)
- ⬜ **5C** Lire les résultats test par test (quel critère est réussi ou échoué)
- ⬜ **5D** Critères cochés au fur et à mesure dans le panneau de leçon, message quand tout est réussi
- ⬜ **5E** Leçon validée : état conservé pour l'étape 7

### ⬜ Étape 6 : explications d'erreurs en français

- ⬜ **6A** Analyse des erreurs Python (type, message, ligne) à partir de la sortie d'erreur
- ⬜ **6B** `erreurs.yaml` : association type d'erreur et message fréquent → explication en français + leçon de rappel
- ⬜ **6C** Affichage dans la console, ligne fautive surlignée dans l'éditeur. Les messages Python montrent le chemin du fichier temporaire (`...\pyland-runs\<id>\main.py`) : le remplacer par un nom lisible (« ton programme »)
- ⬜ **6D** Lien vers la leçon liée (champ `lecons_liees_erreurs`)
- ⬜ **6E** Rédaction des explications pour les erreurs les plus courantes des débutants (`SyntaxError`, `IndentationError`, `NameError`, `TypeError`, `ZeroDivisionError`, `IndexError`, `ValueError`...)

### ⬜ Étape 7 : indices progressifs et progression

- ⬜ **7A** Boutons d'indices : indice 1 (piste), indice 2 (notion), indice 3 (exemple proche), solution en tout dernier recours avec confirmation
- ⬜ **7B** Enregistrement de la progression dans une base SQLite locale (leçons validées, indices utilisés, dernière leçon ouverte), avec numéro de version du schéma pour pouvoir le faire évoluer
  - À vérifier en début d'étape : utiliser le module SQLite intégré à Node (`node:sqlite`, déjà présent dans la version de Node d'Electron) ou la bibliothèque `better-sqlite3` (demande une compilation spécifique à Electron). Je recommande de tester d'abord `node:sqlite`, qui évite toute compilation
- ⬜ **7C** Reprendre là où l'élève s'était arrêté au prochain lancement

### ⬜ Étape 8 : rédaction des 10 à 15 premières leçons

- ⬜ **8A** Plan des chapitres (proposition à valider avec Patrick) : bases et `print`, variables, nombres et texte, `input`, conditions, boucles `for`, boucles `while`, listes, fonctions, un premier petit projet
- ⬜ **8B** Rédaction leçon par leçon : texte, code de départ, tests, trois indices, solution, métadonnées
- ⬜ **8C** Relecture : chaque leçon passe ses propres tests avec `solution.py` et échoue avec `depart.py`
- ⬜ **8D** Test avec de vrais débutants et retours (principe 7 de la méthode de travail)

### Avant de passer à la version 2

- ⬜ Installateur Windows (`npm run build:win`) installable et testé sur une machine sans l'environnement de développement
- ✅ Licence du code : LGPL 3.0 (`LICENSE` + `COPYING`, texte officiel GNU)
- ⬜ Licence Creative Commons des leçons (variante à choisir)
- ⬜ Retours des testeurs débutants analysés

---

## Version 2 : apprendre à comprendre le code *(aperçu, à détailler plus tard)*

- ⬜ **Exécution pas à pas** avec debugpy : avancer ligne par ligne, variables et valeurs visibles
- ⬜ **Interface qui se dévoile** : au départ éditeur, Exécuter et console ; débogueur, terminal et concepteur apparaissent avec les leçons concernées (champ `debloque` des leçons)
- ⬜ **Projets guidés** : calculatrice, jeu de devinettes, carnet d'adresses, découpés en étapes vérifiées
- ⬜ **Ludification légère** : carte du parcours, jours consécutifs, quelques badges

## Version 3 : concepteur d'interface Tkinter *(aperçu)*

- ⬜ Glisser-déposer de widgets, génération du code dans un seul sens (visuel vers code)
- ⬜ Le code généré s'affiche à côté, la ligne du widget sélectionné s'allume
- ⬜ Leçons associées

## Version 4 : concepteur d'interface PySide6 *(aperçu)*

- ⬜ Même principe que la version 3 pour PySide6

## Plus tard *(sans ordre)*

- ⬜ Tuteur IA optionnel qui pose des questions plutôt que de donner la réponse
- ⬜ Mode enseignant : classes, assignation de leçons, suivi de la progression
- ⬜ Installation de paquets avec pip
- ⬜ Version web pour les premières leçons (Pyodide, sans Tkinter ni PySide6)

---

## Décisions récentes

**19 décembre 2026**

- **Leçons** : `lecons/` à la racine du dépôt, copié dans `resources/lecons` de l'application (`extraResources`) ; `chapitre.yaml` = `titre` + `description` ; `indices.md` = sections `# Indice 1` à `# Indice 3` ; titre affiché pris dans `meta.yaml` (pas de titre `#` dans `lecon.md`) ; mode Apprendre au démarrage

**18 décembre 2026**


- **pytest** : installé par PyLand dans un environnement virtuel qui lui est propre (étape 5A)
- **Autocomplétion Pyright** : sous-étape 3D
- **Licence du code** : LGPL 3.0 (fichiers `LICENSE` et `COPYING` ajoutés)
- **Progression** : base SQLite locale (étape 7B)

## Questions ouvertes

Points à trancher avant l'étape concernée.

| Question | Avant l'étape | Pistes |
| --- | --- | --- |
| **Licence des leçons** : quelle variante Creative Commons ? | fin de la version 1 | CC BY-SA (partage dans les mêmes conditions) est cohérente avec un projet libre ; CC BY est plus permissive |
| **Plan des 10 à 15 leçons** | 8 | À rédiger avec Patrick (voir 8A) |
| **Embarquer pytest hors ligne** : fournir les fichiers d'installation avec PyLand, ou accepter une connexion internet au premier lancement | 5 | Je recommande de les embarquer (principe « fonctionne hors ligne », élèves en classe sans internet) |

## Dernière mise à jour

Étapes 1 à 3 terminées. Étape 4 : plan validé, 4A faite et committée, 4A à 4C faites et committées, 4D faite (leçons d'essai et emballage, à valider par Patrick). Prochaine étape : 5 (bouton Vérifier et correction avec pytest), après un plan validé.
