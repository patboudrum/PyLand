# Feuille de route détaillée – PyLand

Ce fichier détaille, étape par étape, ce qui est fait et ce qui vient. Il complète la feuille de route du [cahier des charges](docs/cahier-des-charges.md), qui reste la référence : en cas de désaccord, c'est le cahier des charges qui l'emporte.

**Légende** : ✅ terminé · 🔄 en cours · ⬜ à faire · ❓ à décider

**Fonctionnement** : une étape = un module. Chaque sous-étape se termine par des tests, un commit, puis un arrêt pour que Patrick teste avant de continuer. Ce fichier est mis à jour à la fin de chaque sous-étape.

> Le détail est précis pour l'étape en cours et la suivante, puis de plus en plus approximatif. Les sous-étapes lointaines sont des **propositions** à réviser quand leur tour viendra.

## Vue d'ensemble

| Version | Objectif | État |
| --- | --- | --- |
| **1** | IDE de base + leçons avec correction automatique | 🔄 étapes 1 à 7 sur 8 terminées (7C à valider par Patrick) |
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

### ✅ Étape 5 : bouton Vérifier et correction avec pytest

Plan validé le 19 décembre 2026. Les tests de leçon (`tests.py`) recevront trois fixtures fournies par un plugin pytest que PyLand génère : `code` (texte du code de l'élève), `run(entrees=[...])` (exécute le code de l'élève dans un **sous-processus à part**, avec son propre délai, et renvoie la sortie ; `input()` est alimenté par la liste) et `output` (raccourci pour `run()`). Les résultats sont lus dans un fichier JSON écrit par le plugin, pas dans l'affichage de pytest. Un délai global protège l'ensemble de la vérification.

- ✅ **5A** Environnement virtuel géré par PyLand (à valider à la main)
  - `src/main/python/pytestEnv.ts` (indépendant d'Electron, commande injectable) : `createPytestEnv({ venvDir, wheelsDir }).ensure(python)`. Crée l'environnement au premier besoin avec `python -m venv` dans le dossier de données de l'application (`%APPDATA%\pyland\pytest-env` sous Windows), puis installe pytest avec `pip install --no-index --find-links wheels` : **aucun accès à internet**
  - Marqueur `pyland-env.json` dans l'environnement : Python utilisé (chemin et version) et liste des fichiers d'installation. Si l'un change, l'environnement est recréé ; sinon il est réutilisé après un contrôle (`import pytest`, environ 0,3 s). Un environnement abîmé (pytest disparu, Python désinstallé) est donc réparé tout seul
  - Fichiers d'installation : `wheels/` à la racine (ignoré par git, ≈ 1,8 Mo : pytest 9.2.0, pluggy, iniconfig, packaging, pygments, colorama), téléchargés par `npm run fetch:wheels` (`scripts/fetch-wheels.mjs`, lancé aussi avant `build:unpack`, `build:win`, `build:mac` et `build:linux` ; ne fait rien si le dossier est complet). Copiés dans `resources/wheels` par `extraResources`
  - Échecs : messages en français + détail technique, jamais mémorisés (on peut réessayer). Cas traités : Python absent, fichiers d'installation absents, `venv` indisponible (Linux : commande `sudo apt install python3-venv`, ajoutée aussi au guide d'installation), délais dépassés (création 120 s, installation 180 s), disque plein. Un échec supprime l'environnement à moitié créé ; seul un dossier qui ressemble à un environnement (ou vide) est supprimé
  - Des demandes simultanées partagent un seul travail
  - Canal IPC `pytest:ensure`, `window.api.ensurePytestEnv()` (renvoie `{ ok, pytestVersion, created }` ou l'échec ; le chemin du Python de l'environnement reste dans le processus principal). Rien ne l'appelle encore : le bouton Vérifier arrive en 5D
  - 16 nouveaux tests + 1 (guide Linux) ; 213 au total. 12 tests simulés (messages, délais, refus de supprimer un dossier étranger, réessai, appels simultanés) et 4 avec un **vrai Python et un vrai pytest** (création et vrai test pytest réussi dans l'environnement, réutilisation en 0,3 s, réparation après désinstallation de pytest, recréation quand la version de Python change). Vérifié aussi dans l'application lancée en développement : 1er appel 10 s (`created: true`), 2e appel 0,3 s (`created: false`)
  - Note : ici `py -3` désigne Python 3.14, qui n'a pas pip chez lui ; la création de l'environnement fonctionne quand même, car `venv` fournit son propre pip
  - Non vérifié : coupure réelle d'internet pendant l'installation (`--no-index` l'interdit, mais je n'ai pas débranché le réseau), Linux et macOS, application empaquetée (wheels dans `resources/wheels`) : à voir avec `build:unpack` en fin d'étape
- ✅ **5B** Lancer `tests.py` sur le code de l'élève (à valider à la main)
  - `src/main/lessons/verifier.ts` (indépendant d'Electron) : `startVerification({ pythonPath, testsSource, studentCode, baseDir })` crée un dossier temporaire (`tests.py`, plugin, `pytest.ini` vide pour que pytest ne remonte pas chercher une configuration, code de l'élève dans `work/main.py`), lance `python -m pytest` avec le Python de l'environnement de 5A, puis supprime le dossier dans tous les cas. Renvoie `{ cancel, result }`
  - Plugin pytest de PyLand : `src/main/lessons/plugin/pyland_plugin.py`, un vrai fichier Python intégré au code compilé (`import ... ?raw`) et recopié dans le dossier temporaire. Fixtures : `code`, `run(entrees=None, delai=None)`, `output`. En plus du plan : le texte renvoyé par `run` / `output` porte les attributs `.erreurs` (affichage d'erreur de Python), `.code_retour` et `.ok`. Une même exécution n'est faite qu'une fois même si plusieurs tests la demandent (3 tests sur une boucle infinie = une seule attente)
  - Le code de l'élève tourne dans **son propre sous-processus**, jamais dans pytest : délai de 5 s par exécution (arbre de processus arrêté), sortie gardée à 1 Mo au plus (un affichage sans fin ne remplit pas la mémoire), `input()` alimenté par la liste `entrees` puis entrée fermée (une saisie de trop donne `EOFError`), pas de fenêtre noire sous Windows
  - Limite de temps **globale** de 30 s : au-delà, tout l'arbre de processus est arrêté (statut `delai`, avec les résultats déjà obtenus). Annulation possible à tout moment (`annule`), y compris pendant la préparation de l'environnement
  - Les résultats sont écrits par le plugin au fur et à mesure (`results.jsonl`) et lus par `parseResults` : lecture indépendante de l'affichage de pytest. Statuts (`src/shared/verify.ts`) : `termine`, `delai`, `annule`, `erreur-de-lecon` (`tests.py` cassé : erreur de syntaxe, import impossible), `erreur` (pytest ne fonctionne pas, ou `tests.py` sans aucun test)
  - `src/main/lessons/verifyService.ts` : enchaînement lecture des tests (`reader.getVerification`, nouvelle méthode réservée au processus principal) → environnement de 5A → vérification. Une seule vérification à la fois (`deja-en-cours`). Canaux `lessons:verify` (identifiant + code) et `lessons:verify-cancel` ; `window.api.verifyLesson(id, code)` / `cancelVerification()`. Le résultat était encore **brut** à ce stade (test par test) : le tri par critère et le nettoyage des messages sont venus en 5C
  - `tests.py` des deux leçons d'essai réécrits avec les fixtures et des messages pour l'élève (« Ton programme affiche « Salut » au lieu de « Bonjour » »)
  - 26 nouveaux tests (239 au total), la plupart avec un **vrai Python et un vrai pytest** : solutions des leçons du dépôt réussies et codes de départ échoués, messages d'échec, `code`, accents, `input()`, erreur de syntaxe de l'élève, `tests.py` cassé ou vide, boucle infinie (une seule exécution, plus aucun processus ensuite), affichage sans fin, limite globale (test lent arrêté, processus disparu), annulation (en cours, avant le départ, pendant la préparation), dossier temporaire supprimé, refus d'un second Vérifier, identifiants en forme de chemin refusés. Vérifié aussi dans l'application compilée : bon code, mauvais code (message d'échec reçu), boucle infinie (5,9 s), leçon inconnue, deux appels simultanés (le second refusé) ; aucun processus Python ne reste
  - Points laissés à 5C : un test qui échoue pendant la préparation de la fixture (`output`, par exemple boucle infinie) est signalé `error` et non `failed` : les deux comptent comme « critère non réussi » ; le message brut contient `AssertionError: ...` et le détail de la comparaison de pytest, à nettoyer avant l'affichage
  - Non vérifié : Linux et macOS, application empaquetée (le plugin est intégré au code compilé, donc ne devrait rien demander de plus que `wheels`)
  - À valider à la main : voir la liste de test donnée avec la sous-étape
- ✅ **5C** Résultats lus critère par critère (à valider à la main)
  - `src/main/lessons/verifyResults.ts` (fonctions pures) : `buildVerification(raw, criteria)` associe chaque critère de `meta.yaml` à sa fonction de test et rend, **dans l'ordre de `meta.yaml`**, `{ text, state: 'reussi' | 'echoue' | 'non-execute', message? }`. Types dans `src/shared/verify.ts` (`CriterionResult`, `LessonVerification`)
  - Statut global : `reussie` (tous les critères réussis : leçon validée), `echec`, `delai` (limite globale : ce qui avait fini reste coché, le reste est « non exécuté »), `annule`, `erreur-de-lecon`, `erreur`. Une annulation ou un délai ne valident jamais la leçon, même si tout avait fini
  - Un critère est « réussi » seulement si son test a tourné jusqu'au bout sans être ignoré ; un test paramétré (`test_x[...]`) l'est si toutes ses variantes le sont ; un test en `error` (préparation de `output`) compte comme un échec ; un test de `tests.py` relié à aucun critère est ignoré ; une leçon sans critère n'est jamais validée
  - **Messages nettoyés** (`cleanFailureMessage`) : on garde le texte écrit par l'auteur de la leçon (`assert x == 2, "Il faut afficher 2."`, `pytest.fail("...")`, messages de PyLand comme « Ton programme ne s'est pas arrêté... ») et on jette le détail technique de pytest. Sans message d'auteur (`assert` nu, exception dans le test comme `IndexError`), aucun message : l'interface affichera un texte neutre. 300 caractères au plus. Forme réelle observée avec pytest 9 : le préfixe `AssertionError: ` est toujours présent, même sans message d'auteur
  - `lessons:verify` renvoie désormais ce résultat par critère (et plus le résultat brut de 5B) ; le brut reste interne au processus principal
  - 19 nouveaux tests (258 au total) : 14 de conversion pures (ordre, paramétrage, ignorés, délai, annulation, erreurs, messages) et 5 avec un **vrai pytest** (bon code, mauvais code avec le message de l'auteur, boucle infinie, annulation pendant la préparation, `assert` nu / exception / `pytest.fail` / message d'auteur). Vérifié aussi dans l'application compilée (leçon « plusieurs lignes » : bon code, une seule ligne, boucle infinie)
  - Règle d'écriture pour les leçons (étape 8) : mettre un message pour l'élève dans chaque `assert` de `tests.py`, sinon l'élève n'a que le texte du critère
  - Pas d'interface à valider à la main : rien ne s'affiche avant 5D. À tester dans la console (voir la liste donnée avec la sous-étape)
- ✅ **5D** Bouton Vérifier et critères cochés dans le panneau de leçon (à valider à la main)
  - **Bas du panneau de leçon** (`LessonVerify`, toujours visible, hors de la zone qui défile) : bouton **✔ Vérifier** (raccourci **F6**, choisi car Ctrl+Entrée est pris par Monaco), qui devient **Annuler la vérification** pendant l'exécution, et un bandeau de résultat. Visible seulement dans la vue d'une leçon
  - **Liste « À réussir »** (`LessonCriteria`) : ☐ pas encore vérifié, ✔ vert réussi, ✘ rouge à corriger avec le message de l'auteur de la leçon (ou « Pas encore. » s'il n'y en a pas). État lu aussi par les lecteurs d'écran (« (réussi) », « (à corriger) »)
  - Bandeaux (`describeOutcome`) : « Bravo, la leçon est réussie ! » (vert) ; « Pas encore : il reste N critère(s) à réussir. » ; délai dépassé ; « Vérification annulée. » ; leçon cassée (« ce n'est pas de ta faute », détail technique replié) ; erreur technique ou environnement impossible à préparer (message + « Détail technique » replié + « Clique sur Vérifier pour réessayer »). Sobre, sans ludification (v2)
  - Pendant la vérification : « Vérification en cours… » ; après 3 s, explication que la première fois PyLand prépare la correction (≈ 10 s). L'ancien résultat reste affiché pendant la vérification suivante (pas de clignotement) mais le bandeau « Bravo » disparaît
  - Le code vérifié est celui de l'éditeur, enregistré ou non (pas d'enregistrement automatique). Modifier le code ne décoche rien ; seul un nouveau Vérifier met à jour
  - Le résultat appartient à une leçon : en ouvrir une autre (ou revenir sur la première) l'efface, et une vérification en cours est annulée. Une réponse tardive d'une autre leçon est écartée
  - Vérifier est désactivé tant que Python est en cours de détection ou absent, et inactif en mode **Créer** (F6 aussi). Il est indépendant d'Exécuter : les deux peuvent tourner en même temps
  - Code : `src/shared/verifyDisplay.ts` (règles pures : `viewCriteria`, `describeOutcome`), hook `useVerification`, composants `LessonCriteria` et `LessonVerify`, câblage dans `App` / `LessonPanel`
  - 23 nouveaux tests (281 au total) : règles d'affichage pures, rendu des deux composants (coches, messages sans HTML interprété, bouton désactivé, Annuler, bandeaux, détail replié). **Le hook n'a pas de test automatique** (le dépôt n'a pas d'environnement DOM) : son comportement a été vérifié en pilotant l'application réelle (port de débogage)
  - Vérifié dans l'application lancée : ouverture d'une leçon, Vérifier au bouton (échec avec les deux messages, texte de préparation après 3 s), bon code avec F6 (✔✔ et « Bravo »), boucle infinie puis Annuler (« Vérification annulée », critères non vérifiés), F6 sans effet en mode Créer, résultat effacé en changeant de leçon et en revenant, captures d'écran contrôlées
  - Non vérifié : lecteur d'écran réel, fenêtre très étroite, Linux et macOS
  - À valider à la main : voir la liste de test donnée avec la sous-étape
- ✅ **5E** Leçon validée, état conservé pendant la session (à valider à la main)
  - Hook `useSessionProgress` : ensemble des leçons réussies **en mémoire**, perdu à la fermeture de PyLand. `markValidated(id)` est le point d'accroche de l'étape 7B (enregistrement SQLite). `useVerification(lessonId, onValidated)` appelle ce rappel chaque fois qu'une vérification donne `reussie` (une réussite arrivée au moment d'un changement de leçon est quand même notée)
  - Une leçon réussie **le reste** : un échec ultérieur (l'élève essaie autre chose) ne l'annule pas. Il n'y a pas de bouton pour la « dé-valider »
  - Affichage : ✔ vert devant la leçon dans la liste, et « ✔ Tu as réussi cette leçon. » sous le titre dans la vue de la leçon (même après avoir rouvert la leçon, quand les critères repartent à ☐). Texte « (réussie) » pour les lecteurs d'écran. Composant `ValidatedMark`
  - Rien de plus pour l'instant : pas de compteur par chapitre, pas de déblocage de leçon suivante (le champ `debloque` sert aux outils, v2)
  - 4 nouveaux tests (285 au total) : rendu de la liste (aucune coche au départ, coche seulement sur la bonne leçon, identifiant inconnu ignoré, texte pour lecteurs d'écran). Le hook de progression n'a pas de test automatique (pas d'environnement DOM) : vérifié dans l'application lancée : échec → pas de coche ; succès (F6) → coche dans la liste et mention dans la leçon ; nouvel échec → la coche reste ; autre leçon non cochée ; capture d'écran contrôlée
  - `tests.py` de la leçon 1 : message dédié quand le programme n'affiche rien (« affiche «  » au lieu de « Bonjour » » était maladroit)

**Fin d'étape 5** : l'élève clique sur Vérifier (ou F6), voit ses critères cochés ou expliqués, la leçon réussie est marquée pour la session. Vérifié aussi sur l'application **empaquetée** (`npm run build:unpack`, `dist/win-unpacked/PyLand.exe` pilotée par le port de débogage) : les fichiers de `wheels/` sont dans `resources/wheels`, l'environnement de pytest se crée (≈ 11 s, sans internet), bon code → `reussie`, mauvais code → `echec` avec le message de l'auteur, réutilisation en < 1 s, aucun processus Python ni PyLand ne reste. Non vérifié : l'installateur lui-même, Linux, macOS, une machine sans environnement de développement.

### ✅ Étape 6 : explications d'erreurs en français

- ✅ **6A** Analyse des erreurs Python (type, message, ligne) à partir de la sortie d'erreur (à valider par Patrick : rien ne s'affiche encore)
  - Plan validé le 19 décembre 2026, avec trois choix : lien de leçon = `lecons_liees_erreurs` de la leçon ouverte, puis champ `lecon` de `erreurs.yaml` en secours ; en mode Créer l'explication et le lien s'affichent aussi (un clic bascule en Apprendre) ; la console garde le message brut de Python et ajoute l'explication dessous
  - `src/shared/pythonError.ts` (fonctions pures) : `parsePythonError(stderr)` renvoie `{ type, qualifiedType, message, suggestion?, frames[] }` (chaque étape : fichier, ligne, fonction, ligne de code) ou `null` s'il n'y a pas d'erreur à expliquer (`sys.exit("fini")`, texte quelconque, trace coupée). `findStudentLine(error, isStudentFile)` donne la ligne fautive **dans le fichier de l'élève** : la dernière étape qui s'y trouve (une erreur levée dans un module voisin désigne la ligne qui l'a appelé)
  - Cas traités : erreurs d'exécution et de syntaxe (écrites sans en-tête `Traceback`), `IndentationError` sans repère, erreurs enchaînées (on garde la dernière), récursion (`[Previous line repeated]`), message multiligne ou vide, type avec module, suggestion « Did you mean: 'x'? », fins de ligne Windows, texte écrit sur stderr avant l'erreur
  - 51 nouveaux tests (336 au total) : 18 unitaires, et 33 avec un **vrai Python 3.13** passé par le vrai `startRun` (`src/main/python/pythonErrorCorpus.test.ts`) : 26 erreurs courantes de débutants (type, message, ligne attendus), suggestion, `sys.exit`, avertissement avant l'erreur, erreur dans un module voisin (exécution ou syntaxe)
  - Pour 6B : `KeyboardInterrupt` et `SystemExit` sont analysés comme les autres ; c'est à l'explication de décider de ne pas les traiter comme une erreur. Les `ExceptionGroup` (traces avec `+ |`) donnent `null`. Les colonnes (`^^^`) ne sont pas lues : seule la ligne est utilisée
  - Pas d'interface à valider à la main
- ✅ **6B** `erreurs.yaml` : association type d'erreur et message fréquent → explication en français + leçon de rappel (à valider par Patrick : rien ne s'affiche encore)
  - `lecons/erreurs.yaml` (à côté des chapitres, donc copié dans `resources/lecons` par `extraResources`, relu à chaque demande). Une entrée par type d'erreur : `titre` et `explication` (Markdown) obligatoires, `pistes` (5 au plus), `lecon` (leçon de rappel), et `cas` : des messages précis, essayés dans l'ordre, chacun avec un `motif` (expression régulière cherchée dans le message anglais de Python) et sa propre `explication` ; titre, pistes et leçon du type d'erreur sont repris s'ils manquent. Le fichier commence par un mode d'emploi en commentaires
  - Dans un texte, `{nom}` est remplacé par ce que capte `(?<nom>...)` dans le motif (valeur nettoyée : une ligne, sans apostrophe inversée, 80 caractères au plus) ; `{type}` par le nom de l'erreur
  - Choix de l'explication (`errorExplainer.ts`, pur) : premier cas dont le motif est trouvé, sinon l'entrée du type, sinon celle de son parent connu (`ModuleNotFoundError` → `ImportError`, `IndentationError` → `SyntaxError`, `ZeroDivisionError` → `ArithmeticError`...), sinon un **texte général** (`known: false`) écrit dans le code. `KeyboardInterrupt`, `SystemExit` et `GeneratorExit` ne sont jamais expliqués. La suggestion de Python (« Did you mean ») est transmise telle quelle à l'interface (6C)
  - Validation (`errorGuideParsing.ts`, pur) : une entrée ou un cas mal formé est écarté et signalé (champ manquant, motif qui n'est pas une expression régulière, `{x}` non défini par le motif, trop de pistes, nom de leçon mal écrit), un champ inconnu (faute de frappe) est un avertissement, et une leçon de rappel inexistante aussi. Ces problèmes apparaissent dans la section « Problèmes dans les leçons » du panneau (`where: erreurs.yaml`). Le fichier est facultatif
  - `LessonReader.getErrorGuide()` (lit seulement `erreurs.yaml`, pas toutes les leçons) ; canal `errors:explain` / `window.api.explainError(stderr)` : le renderer n'envoie que le texte d'erreur (les 100 000 derniers caractères sont examinés) et reçoit `{ explained: false }` ou `{ explained: true, explanation: { type, message, suggestion?, title, explanation, hints, lesson?, known } }`. Types : `src/shared/errorExplain.ts`
  - Contenu de départ (6E complète) : `NameError` (+ cas du nom inconnu), `SyntaxError` (parenthèse jamais fermée, texte non terminé, `:` manquant, `=` au lieu de `==`), `ZeroDivisionError`, `TypeError` (texte + nombre, argument manquant)
  - 49 nouveaux tests (385 au total) : 13 de validation du format, 13 de choix de l'explication, 8 du lecteur (fichier absent, invalide, entrée cassée, leçon inexistante, UTF-8, relecture à chaud), et 15 sur le vrai `lecons/erreurs.yaml` dont 14 avec un **vrai Python 3.13** face au vrai `lecons/erreurs.yaml` (chaque motif est vérifié contre le vrai message : un motif qui ne correspondrait pas au vrai Python ferait échouer le test). Vérifié aussi dans l'application lancée : `window.api.explainError` avec une `NameError` à suggestion, une `SyntaxError`, une erreur inconnue, du texte sans erreur, `KeyboardInterrupt` et une valeur invalide
  - Point d'attention pour 6E : en YAML, un texte ne doit pas commencer par `` ` `` ou `'` (le mettre entre guillemets) et les pistes s'écrivent en liste avec des tirets (pas `[...]`, qui casse avec `{nom}`)
- ✅ **6C** Affichage dans la console, ligne fautive surlignée dans l'éditeur, chemins lisibles (à valider par Patrick)
  - **Chemins** : `src/main/python/errorPaths.ts` réécrit, dans les lignes `File "...", line N` de stderr uniquement, le chemin du programme de l'élève : son nom de fichier s'il est enregistré (un fichier voisin importé est donné à partir de son dossier : `outils.py`), « ton programme » sinon (`UNNAMED_PROGRAM_NAME`, `src/shared/run.ts`). Les fichiers de Python et des bibliothèques gardent leur chemin ; stdout n'est jamais touché. Une ligne `File` coupée entre deux morceaux est retenue jusqu'à sa fin (tout autre texte passe tout de suite, une invite écrite sur stderr n'est donc pas retardée). Sous Windows la comparaison ignore la casse. Branché dans `python/ipc.ts` avant le regroupement de la sortie ; l'événement `python:exit` porte maintenant `programName`
  - **Explication dans la console** : le message de Python reste, suivi de « Programme terminé avec une erreur (code 1) », puis d'un bloc bleu `ErrorHelp` « Que s'est-il passé ? » (titre, bouton « Ligne N : code », explication, « Tu voulais peut-être écrire `x` ? » quand Python propose un nom, liste « À essayer »). Les textes passent par `LessonMarkdown` (mêmes protections que les leçons : HTML ignoré, liens non cliquables). La console passe de 200 à 320 px tant qu'une explication est affichée, et défile pour montrer le **début** du bloc. Le message de Python est plus haut, à remonter en défilant
  - **Quand** : à la fin d'un programme qui s'arrête avec un code non nul et du texte d'erreur. Pas d'explication pour un arrêt par l'élève, un Python qui n'a pas pu démarrer, `sys.exit(3)` ou un `KeyboardInterrupt`. Effacer, un nouveau lancement ou une réponse arrivée trop tard (numéro de génération) l'écartent
  - **Ligne fautive** : dernière étape de l'erreur située dans le fichier de l'élève (`findStudentFrame`). Surlignage Monaco (fond rouge pâle, trait dans la marge, repère dans la règle de droite) ; la vue y est amenée sans déplacer le curseur. Cliquer « Ligne N » place le curseur et rend le focus à l'éditeur (`CodeEditor` expose `goToLine`). Le surlignage disparaît dès que le code change ou qu'on change de document, et revient si l'élève retrouve exactement le même code (règle pure `errorLineToShow`)
  - Code : `src/shared/runError.ts` (assemblage de l'erreur, règle du surlignage, borne du texte d'erreur : pur, testé), hook `useRun` (état `error`), composants `ErrorHelp`, `Console`, `CodeEditor`
  - 34 nouveaux tests (419 au total) : 5 sur le choix du nom affiché, 7 sur la réécriture par morceaux (tous les découpages de 1 à 12 caractères), 4 avec un **vrai Python** (programme sans fichier, erreur de syntaxe, fichier dans un dossier à espaces et accents avec `import` voisin, erreur dans la bibliothèque de Python), 11 sur `runError`, 6 de rendu (`ErrorHelp`, `Console`, HTML non interprété), 1 sur `findStudentFrame`
  - Le hook et l'éditeur n'ont pas de test automatique (pas d'environnement DOM) : vérifiés en pilotant l'application lancée. `NameError` avec suggestion (chemin « ton programme », bloc affiché, une ligne surlignée, clic sur « Ligne 2 » → focus dans l'éditeur, une frappe → surlignage disparu), `SyntaxError`, `sys.exit(3)` (rien), boucle infinie arrêtée (rien), `ZeroDivisionError`, Effacer (bloc et console reviennent à la normale), erreur inconnue (texte général), relance sans erreur (bloc disparu), captures d'écran contrôlées
  - **Correction (faite en 6E)** : j'avais d'abord noté ici que Python 3.14 donnait « Perhaps you forgot a comma? » pour `x = [1, 2`. C'était faux : le test piloté tapait le code dans Monaco, qui **referme tout seul les crochets et parenthèses** à la saisie ; le code réellement exécuté n'était donc pas celui que je croyais. Avec un vrai fichier, 3.13 et 3.14 donnent tous deux « '[' was never closed ». Les vraies différences entre versions sont listées en 6E
  - Non vérifié : fichier enregistré lancé depuis l'application (les boîtes de dialogue ne se pilotent pas par le port de débogage ; la réécriture est testée avec un vrai fichier et un vrai Python), très petite fenêtre, lecteur d'écran, Linux et macOS
  - Ajout au passage : `.vitest/` dans `.gitignore` (cache de Vitest)
- ✅ **6D** Lien vers la leçon liée (champ `lecons_liees_erreurs`) (à valider par Patrick)
  - Bouton **« Revoir la leçon « titre » »** en bas du bloc d'explication. Choix de la leçon (`chooseLesson`, dans `errorExplainer.ts`) : 1. le `lecons_liees_erreurs` de la leçon **ouverte** pour ce type d'erreur, ou pour un type plus général (un lien écrit pour `SyntaxError` vaut aussi pour `IndentationError` et `TabError`, le plus précis l'emporte) ; 2. sinon le champ `lecon` de `erreurs.yaml` (cas, puis type d'erreur). Jamais la leçon déjà ouverte, ni une leçon introuvable ou écartée (le lien suivant est alors essayé)
  - En mode **Créer**, la leçon ouverte ne compte pas (le code n'est pas pour elle) : seul le lien de `erreurs.yaml` s'applique. Cliquer le bouton bascule en **Apprendre** et ouvre la leçon (« Enregistrer ? » si le document est modifié ; si l'élève annule, il reste où il était ; si c'est déjà la leçon en cours, son code de départ n'est pas remis). Le bouton disparaît quand sa leçon est déjà affichée dans le panneau
  - `ErrorExplanation.lesson` devient `{ id, title }`. `LessonReader.getErrorLessons(idLeçonOuverte)` donne les liens de cette leçon, son identifiant et les titres des leçons utilisables ; `errors:explain` / `window.api.explainError(stderr, lessonId)` reçoit en plus l'identifiant de la leçon ouverte (accepté seulement s'il a la forme d'un identifiant, jamais utilisé comme chemin). `useRun().run(code, lessonId)`
  - L'état « liste / leçon » du panneau passe dans `useLessons` (`listOpen`, `setListOpen` ; ouvrir une leçon montre son texte) pour qu'un lien puisse l'afficher
  - 17 nouveaux tests (436 au total) : 8 de choix de la leçon (priorité, types parents, leçon courante, lien introuvable, sans liste de leçons), 3 du lecteur (titres, liens, identifiants inconnus ou malformés, leçon écartée), 3 sur le vrai `erreurs.yaml` avec un vrai Python (leçon 2 ouverte → leçon 1 proposée ; leçon 1 ouverte → rien ; erreur sans lien → rien), 3 de rendu du bouton
  - Vérifié dans l'application lancée : leçon 2 ouverte + erreur de syntaxe → bouton vers « Afficher un message » ; clic → la leçon 1 s'ouvre, bouton masqué ; leçon 1 ouverte + même erreur → aucun bouton ; mode Créer + même erreur → bouton (lien de `erreurs.yaml`) ; clic → bascule en Apprendre. Boîte « Enregistrer ? » : le document a été ramené à son état d'origine (Ctrl+Z) avant de cliquer, car une boîte système ne se pilote pas à distance ; l'apparition de cette boîte avec un document modifié, constatée par accident, est le comportement attendu
  - Non vérifié : la boîte « Enregistrer ? » suivie de « Annuler » depuis ce bouton (même chemin de code que le choix d'une leçon dans la liste), lecteur d'écran, Linux et macOS
  - À savoir : l'explication reste affichée dans la console quand on ouvre une autre leçon (c'est la sortie du dernier lancement)
- ✅ **6E** Rédaction des explications pour les erreurs les plus courantes des débutants (à relire par Patrick : c'est du texte pédagogique)
  - `lecons/erreurs.yaml` : 18 types d'erreur, 62 cas précis. **`SyntaxError`** (18 cas : parenthèse jamais fermée, fermée sans ouverture, mauvais signe de fermeture, texte ou triples guillemets non terminés, `:` oublié, `=` au lieu de `==`, valeur à gauche du `=`, virgule oubliée, `print` sans parenthèses, guillemets courbes copiés, caractère invisible, `return`/`break`/`continue` hors de place, nombre collé à des lettres, zéro devant un nombre, paramètres dans le désordre, f-string mal fermée), **`IndentationError`** (4 cas, dont `TabError`), **`NameError`**, **`UnboundLocalError`**, **`TypeError`** (18 cas : texte + nombre, liste + nombre, valeur `None`, calcul entre types incompatibles, texte × texte, comparaison texte/nombre, « n'est pas appelable », « n'est pas indexable », « n'est pas itérable », `len`, position non entière, modification d'un texte, clé non hachable, `range` avec un décimal, trop ou pas assez de valeurs, paramètre inconnu, `join` avec des nombres), **`ZeroDivisionError`**, **`IndexError`** (4 cas), **`KeyError`**, **`ValueError`** (7 cas : `int("")`, `int("abc")`, `float("3,5")` avec le conseil du point décimal, valeurs à répartir, valeur absente d'une liste, domaine mathématique, intervalle vide), **`UnicodeDecodeError`**, **`AttributeError`** (4 cas), **`ImportError`** (2 cas) / **`ModuleNotFoundError`**, **`OSError`** / **`FileNotFoundError`** / **`PermissionError`**, **`EOFError`**, **`RecursionError`**
  - Cas dédié du **fichier qui porte le nom d'un module de Python** (`random.py`, `turtle.py`, `tkinter.py`...), noté depuis 3C : Python 3.13 et 3.14 écrivent « consider renaming ... same name as the standard library module named 'x' », l'explication le reprend. Un fichier voisin qui n'a pas la fonction demandée, ou deux fichiers qui s'importent mutuellement, ont leur explication (« consider renaming ... library you intended to import » est le message de Python pour un fichier de l'élève ; « partially initialized module » n'apparaît jamais chez l'élève, ce cas a donc été retiré)
  - Ton : tutoiement, mots simples, `code` en retrait, 1 à 4 pistes de la plus simple à la plus fine, sans donner la réponse complète ; le vocabulaire anglais de Python (`str`, `int`, `NoneType`...) est expliqué quand il apparaît ; conseils propres à PyLand (« Enregistre ton programme, puis mets le fichier dans le même dossier », « le champ de saisie de la console », PyLand n'installe pas encore de modules)
  - Aucun champ `lecon` ajouté en dehors de `SyntaxError` : il n'existe que deux leçons. **À faire à l'étape 8** : relier chaque erreur à la leçon qui l'enseigne (`lecon:` dans `erreurs.yaml` et/ou `lecons_liees_erreurs` dans les `meta.yaml`)
  - **Vérifié avec plusieurs versions de Python** : `repoErrorGuide.test.ts` lance chaque exemple (87) avec **toutes les versions installées** (ici 3.13.1 et 3.14.7, soit 174 exécutions) et contrôle titre, type, fragments de l'explication, et que `known` est vrai. Un dernier test exige que **chaque cas du fichier** soit confirmé par un vrai message de Python (un motif qui ne correspond à aucun message réel fait échouer le test). Il a servi : un exemple de la forme `"expected a nonnegative input"` (3.14) contre `"math domain error"` (3.13), deux motifs « partially initialized » inutilisables, etc.
  - **Différences réelles 3.13 / 3.14 observées** sur ~140 erreurs : seulement 9 messages (`//`, `%` et `/` flottant en `ZeroDivisionError` ; `unhashable type` ; `too many values to unpack (expected 2, got 3)` ; `list.index` ; `math.sqrt(-1)` ; `random.randint` vide). Les motifs sont écrits pour couvrir les deux
  - 182 nouveaux tests (618 au total), dont 200 dans `repoErrorGuide.test.ts` (les 18 d'avant en font partie)
  - Un test sur 618 a échoué **une seule fois** au cours d'une exécution complète (sans que j'aie pu voir lequel), puis n'a plus échoué en 7 exécutions complètes de suite. Je ne l'ai pas identifié ; à surveiller (tests sensibles au temps sous charge ?)
  - Pas d'interface à valider à la main. À relire : le **contenu** de `lecons/erreurs.yaml` (justesse, ton, longueur), la console faisant 320 px de haut quand une explication est affichée

**Fin d'étape 6** : un programme qui plante affiche, sous le message de Python, une explication en français avec la ligne fautive surlignée, des pistes et un lien vers la leçon à revoir ; les chemins sont lisibles.

### ✅ Étape 7 : indices progressifs et progression

- ✅ **7A** Boutons d'indices et solution en dernier recours (à valider par Patrick)
  - Plan validé le 19 décembre 2026, avec ses trois choix : la solution n'est possible qu'**après les 3 indices** puis confirmation ; brouillon du code de l'élève en 7C ; pas de bouton de réinitialisation de la progression (supprimer `progression.db`)
  - **Processus principal** : `LessonReader.getHint(id, n)` et `getSolution(id)` ; canaux `lessons:hint` (identifiant + numéro de 1 à 3, validés) et `lessons:solution`. Le texte des indices et `solution.py` ne partent **jamais** avec la leçon ni avec la liste (testé) : un indice à la fois, sur demande. Identifiants en forme de chemin, numéros hors limites et leçons écartées sont refusés. Le dossier est relu à chaque demande
  - **Interface** (section « Besoin d'un coup de main ? » dans la vue de la leçon, au-dessus des critères) : un seul bouton à la fois « 💡 Demander l'indice N » ; les indices ouverts restent affichés (Markdown, mêmes protections que les leçons). Après l'indice 3, un bouton discret « Voir la solution » ouvre une confirmation en ligne (« Je continue à chercher » / « Oui, voir la solution ») ; la solution s'affiche alors dans un bloc en lecture seule, **sans toucher au code de l'éditeur**. Avant l'indice 3, une ligne explique que la solution viendra après les 3 indices. Ce qui vient d'apparaître est amené à l'écran (défilement du panneau)
  - **État** : en mémoire pour la session, leçon par leçon (revenir sur une leçon retrouve ses indices ; une leçon réussie garde son aide). Hook `useHelp` : un double clic n'ouvre qu'un indice, et la solution est refusée tant que tous les indices ne sont pas ouverts. L'enregistrement durable est le travail de 7B
  - Code : `src/shared/helpDisplay.ts` (règles pures), `useHelp`, `LessonHelp` (+ `LessonHelpView`, sans état, testé), câblage `App` → `LessonPanel`
  - 24 nouveaux tests (642 au total) : règles d'ouverture (6), lecteur (8 : ordre, Markdown conservé, numéros invalides, rien dans `get`/`list`, tentatives de chemin, leçon écartée, relecture à chaud), rendu (10 : indices cumulés, message « solution possible après… », bouton désactivé pendant une demande, HTML non interprété, confirmation, solution affichée comme texte). Typecheck et lint propres
  - Le hook et le défilement n'ont pas de test automatique (pas d'environnement DOM) : vérifiés en pilotant l'application lancée (indices 1 à 3, double clic sur l'indice 3 = un seul indice, annulation de la confirmation, solution, changement de leçon et retour, défilement jusqu'à l'élément apparu, captures d'écran contrôlées). Le texte des indices est absent du DOM tant qu'il n'est pas demandé
  - Non vérifié : lecteur d'écran, très petite fenêtre, application empaquetée
  - À savoir : dans Git Bash, `npx vitest run <fichier>` échoue (« Cannot read properties of undefined (reading 'config') ») alors que tout passe sous PowerShell : lancer les tests depuis PowerShell
- ✅ **7B** Progression enregistrée dans une base SQLite locale (à valider par Patrick)
  - **Choix de la base** : `node:sqlite` (module intégré à Node), vérifié dans l'Electron du projet (Electron 44, Node 24.24, SQLite 3.54), en développement **et** dans l'application empaquetée (`build:unpack`). Aucune bibliothèque à compiler, rien à ajouter à `asarUnpack`. Fichier : `progression.db` dans le dossier de données (`%APPDATA%\pyland\progression.db` sous Windows ; pour repartir de zéro, fermer PyLand et supprimer ce fichier)
  - **Service** `src/main/progress/progressService.ts` (indépendant d'Electron, chemin injecté). Version du schéma = `PRAGMA user_version`, liste de migrations numérotées (`MIGRATIONS`, chacune dans une transaction : une migration qui échoue est annulée entièrement). Tables : `lesson_progress` (`lesson_id`, `validated_at`, `hints_used`, `solution_viewed`, `last_opened_at`) et `app_state` (clé/valeur : `last_lesson`)
  - **Principe : la progression ne gêne jamais l'IDE ni ne perd le travail.** La lecture se fait toujours dans une copie en mémoire, chargée à l'ouverture ; la base est écrite au passage. Une écriture qui échoue (base verrouillée, disque plein) garde tout pour la session et affiche un avertissement
  - **Pannes** (chacune avec un message en français, affiché dans un bandeau ambre fermable sous l'en-tête) : dossier impossible à créer ou accès refusé → mémoire seule, fichier non touché ; **fichier abîmé** (SQLite 11 ou 26 : pas une base) → renommé `progression.db.abime-<date>` (jamais supprimé) et base neuve créée ; **fichier d'une version plus récente** de PyLand → non touché, mémoire seule ; dossier à la place du fichier → non touché. Seule une vraie corruption met un fichier de côté
  - **Qui écrit quoi** : le renderer ne peut que **lire** (`progress:get` / `window.api.getProgress()`) et dire quelle leçon vient de s'ouvrir (`progress:lesson-opened`, appelé par `useLessons.open` une fois le code de départ chargé). La **réussite** est notée par `verifyService` (`onValidated`, uniquement quand le statut est `reussie` ; une erreur du rappel ne change pas le résultat), les **indices** et la **solution vue** par les canaux `lessons:hint` / `lessons:solution`, au moment où le texte part. L'interface ne peut donc rien fabriquer. Identifiants et numéros validés à nouveau dans le service
  - **Interface** : `useSessionProgress` (mémoire de session, 5E) est remplacé par `useProgress` (lecture de la progression, `reload` après une réussite). Les ✔ de la liste et la mention « Tu as réussi cette leçon » viennent donc de la base et survivent à la fermeture de PyLand. `useHelp(lessonId, hintCount, saved)` : à la première ouverture d'une leçon dans la session, il redemande les indices déjà ouverts (et la solution si elle a été vue) au processus principal, pour que l'élève retrouve son aide
  - 21 nouveaux tests (663 au total) avec de **vrais fichiers SQLite** : création et schéma, persistance après réouverture (réussite, indices, solution, dernière leçon), réussite notée une fois (date de la première conservée), plus grand numéro d'indice conservé, identifiants et numéros absurdes ignorés, leçon disparue conservée, migration v1 → v2 sans perte, migration en échec annulée (fichier intact), version plus récente intouchée, fichier abîmé mis de côté (contenu identique), fichier vide ou tronqué, dossier impossible, dossier à la place du fichier, base verrouillée par un autre programme pendant une écriture (rien de perdu, avertissement), valeurs absurdes assainies à la lecture ; et 3 tests de `verifyService` avec le vrai pytest (réussite notée, rien noté sur échec, annulation ou environnement impossible, erreur du rappel sans effet)
  - **Vérifié dans l'application lancée** (dossier de données jetable `--user-data-dir`, ta vraie progression n'a pas été touchée) : progression vide au départ ; ouverture de leçon notée ; 2 indices notés ; bon code + F6 → réussie notée (✔ dans la liste et dans la leçon) ; fermeture et relance → ✔, dernière leçon et les 2 indices retrouvés ; 3e indice + solution → relance → les 3 indices et la solution sont revenus ; fichier de progression remplacé par du hasard → bandeau d'avertissement (fermable), ancien fichier gardé, PyLand fonctionne et enregistre dans la base neuve. Vérifié aussi dans l'application **empaquetée** (`dist/win-unpacked/PyLand.exe`) : base créée, indice et dernière leçon écrits. La base a été relue directement (contenu et `user_version` = 1)
  - Non vérifié : Linux et macOS, une machine sans l'environnement de développement, deux PyLand lancés en même temps (le délai de 2 s d'une base occupée est testé, pas ce cas réel)
  - **Un test a échoué une fois** sur 7 exécutions complètes (663 tests), juste après la fermeture de l'application empaquetée, donc sous charge ; je n'ai pas pu voir lequel et il n'a pas échoué dans les 6 exécutions suivantes (dont deux suites lancées en parallèle). Déjà observé en 6E : à surveiller
- ✅ **7C** Reprendre là où l'élève s'était arrêté (à valider par Patrick)
  - **Reprise au lancement** : PyLand rouvre la **dernière leçon ouverte** (texte, code, indices déjà ouverts, solution si elle avait été vue). Décision prise **une seule fois**, quand la progression et la liste des leçons sont lues (`lessonToResume`, pure) : seulement en mode Apprendre, seulement si l'élève n'a encore rien commencé, et sans message si la leçon n'existe plus (la liste s'affiche). Passer ensuite de Créer à Apprendre ne rouvre jamais une leçon de force. En Créer, PyLand ne restaure pas de document
  - **Mode mémorisé** (comme annoncé en 4C) : `progress:set-mode` / `window.api.setMode`, relu au lancement. `App` attend que la progression soit lue avant de s'afficher (quelques ms) pour ne jamais montrer un instant la mauvaise disposition
  - **Brouillon du code** : le code de l'élève est enregistré par leçon (table `lesson_drafts`, **migration 2** : première vraie migration du schéma, `user_version` passe de 1 à 2 sans rien perdre) après 600 ms sans frappe (`useLessonDraft`). Il est aussi envoyé tout de suite quand on change de leçon ou de document et à la fermeture ou au rechargement de la page. Revenir exactement au code de départ **supprime** le brouillon ; le code restauré n'est jamais réécrit. Au plus 200 000 caractères. Ouvrir une leçon (liste, « Revoir la leçon », reprise) donne le brouillon s'il existe, sinon le code de départ ; le document restauré n'est **pas** « modifié » (pas de ● ni de question inutile)
  - **Le brouillon n'est écrit que pour le document de la leçon** : après « Nouveau » ou « Ouvrir », l'éditeur contient autre chose et rien n'est enregistré pour la leçon (`lessonDocumentId`, annoncé par `startFromText` qui renvoie maintenant le numéro du nouveau document). Les brouillons ne sont jamais envoyés avec la progression (`progress:get`), seulement à la demande pour une leçon (`progress:get-draft` / `save-draft` / `clear-draft`, identifiant et taille validés)
  - **Bouton « ↺ Recommencer »** (en-tête de la leçon) : actif seulement si le document est celui de la leçon et que le code a changé ; confirmation en ligne (« Non, je garde mon code » / « Oui, recommencer ») qui se ferme si on change de leçon. Il remet le code de départ dans le même document : **Ctrl+Z ramène tout le code** (un point d'annulation est posé juste avant ; sans lui Monaco fusionnait le remplacement avec la dernière frappe et Ctrl+Z perdait un mot de plus : trouvé en pilotant l'application)
  - Code : `src/shared/resume.ts` (`resolveMode`, `lessonToResume`, `draftAction`, `canRestart` : pures), `ProgressService` (`setMode`, `getDraft`, `saveDraft`, `clearDraft`), `useLessonDraft`, `LessonRestart`, `useLessons` (`lessonDocumentId`, brouillon à l'ouverture), `CodeEditor.markUndoPoint`
  - 22 nouveaux tests (685 au total) : service avec de **vrais fichiers SQLite** (mode, brouillons : enregistrer / remplacer / supprimer / vide / indépendance / refus trop long ou identifiant mal formé / absents du résumé / mémoire seule / écriture impossible / fichier abîmé ; **migration d'un vrai fichier version 1** vers la version 2 sans perte, migrations chaînées, migration en échec annulée), règles pures de reprise, rendu du bouton et de la confirmation
  - **Vérifié dans l'application lancée** (dossier de données jetable) : brouillon écrit en base ~0,6 s après la frappe ; Recommencer (non = rien ne change, oui = code de départ, bouton grisé, brouillon supprimé), Ctrl+Z = code complet ; rechargement → leçon rouverte seule avec le brouillon, sans ● ; frappe puis rechargement après 150 ms → brouillon conservé (un rechargement dans la milliseconde qui suit la frappe n'a pas le temps d'être pris en compte) ; « Nouveau » → Recommencer grisé et brouillon de la leçon intact ; passage en Créer → relance en Créer sans leçon rouverte → passage en Apprendre = liste ; relance en Apprendre → leçon, brouillon et indice restaurés ; captures contrôlées
  - Non vérifié : l'exécutable empaqueté après cette sous-étape (la base et `node:sqlite` l'ont été en 7B ; la table ajoutée passe par la même migration), changement de leçon avec « Enregistrer ? » (boîte système non pilotable : la logique d'envoi à ce moment est la même que pour « Nouveau »), Linux, macOS, lecteur d'écran
  - À savoir : le document d'une leçon modifiée reste « modifié » (● et question « Enregistrer ? » en quittant) même si son brouillon est enregistré : c'est le comportement de 4B, conservé. À trancher plus tard : ne plus poser la question pour un document de leçon (le brouillon le rattrape) ?
  - **Test instable corrigé** : `runner.test.ts` « affiche la sortie en direct » mesurait l'écart d'heure entre deux morceaux de sortie ; sous charge ils arrivaient ensemble (écart 0) et le test échouait de temps en temps (une exécution complète sur 6 en boucle ; très probablement le même échec qu'en 6E et en 7B, jamais identifié à l'époque). Il ne dépend plus de l'heure : le programme affiche « un » puis attend une réponse que le test n'envoie qu'après avoir reçu « un », donc il ne peut aboutir que si la sortie est vraiment en direct. 3 exécutions complètes depuis, sans échec (trop peu pour affirmer qu'il est guéri : à surveiller)

**Fin d'étape 7** : l'élève ouvre les indices un à un, la solution n'arrive qu'en dernier recours ; sa progression, son code et son mode survivent à la fermeture de PyLand et il reprend où il s'était arrêté.

### ✅ Interlude : interface au thème de PyLand (décembre 2026, hors étapes)

Demandé par Patrick avant l'étape 8 : les barres de défilement et les boîtes de dialogue du système ne suivaient pas le thème sombre.

- ✅ Barres de défilement sombres partout (mêmes teintes que Monaco)
- ✅ Boîtes **Ouvrir** et **Enregistrer sous** dessinées dans l'interface : raccourcis (Mes programmes, Documents, Bureau, Dossier personnel, disques), dossier courant, liste (dossiers puis `.py`), champ de nom, `.py` ajouté si absent, confirmation « Remplacer ? », noms refusés expliqués (caractères interdits, noms réservés Windows). Le processus principal retient le dossier affiché : l'interface n'envoie jamais de chemin
- ✅ Boîte « Enregistrer les modifications ? » dessinée dans l'interface (plus de `dialog.showMessageBox`)
- Tests : 724 au total, tous réussis (nouveaux : règles pures, vrais dossiers, gestion de la boîte, rendu des composants). Vérifié en pilotant l'application : ouverture, navigation, remplacement, Échap, enregistrement réel, enchaînement « Enregistrer ? » → Enregistrer sous, rechargement de la fenêtre boîte ouverte
- Pas fait (non demandé) : « Nouveau dossier » dans la boîte, afficher les fichiers qui ne sont pas `.py`, thème clair

### 🔄 Étape 8 : rédaction des 16 premières leçons

- ✅ **8A** Plan validé par Patrick le 19 décembre 2026 (voir ci-dessous). Ajout demandé : une leçon sur les **commentaires** dans les bases (16 leçons au lieu de 15, au-delà de la fourchette « 10 à 15 » du départ)
- 🔄 **8B** Rédaction chapitre par chapitre. Chaque leçon : `lecon.md` (100 à 150 mots, un exemple, « À toi de jouer »), `depart.py` commenté, `tests.py` (2 à 3 critères, message pour l'élève dans chaque `assert`), `indices.md` (piste, notion, exemple proche), `solution.py`, `meta.yaml`. Une seule notion nouvelle par leçon ; les tests jugent le résultat, pas la forme (sauf quand la forme est l'objectif : `for`, `while`, `def`, contrôlés avec `ast`) ; les leçons avec `input()` sont testées avec au moins deux jeux de réponses ; pas de `random`. **Arrêt après chaque chapitre** pour que Patrick teste
  - ✅ **8B0** Contrôle automatique de toutes les leçons du dépôt (voir ci-dessous)
  - ✅ **8B1** Chapitre 01 Les bases (à valider par Patrick) : 1. Premier `print` ✅ (existe), 2. Plusieurs lignes ✅ (existe), 3. Les commentaires, 4. Ma première erreur (`Print` → NameError, guillemet oublié → SyntaxError)
    - **3. Les commentaires** (`03-commentaires`) : `#`, commentaire en fin de ligne, `#` dans un texte qui n'en est pas un, désactiver une ligne. Exercice : ajouter un commentaire explicatif et transformer `print("Message secret")` en commentaire sans l'effacer. 3 critères : commentaire explicatif, ligne désactivée mais toujours présente, affichage « Bonjour » / « Au revoir ». Les commentaires sont lus avec le module `tokenize` de Python (un `#` dans un texte n'est pas compté ; un code cassé donne simplement « aucun commentaire »)
    - **4. Ma première erreur** (`04-premiere-erreur`) : lire le message, la ligne surlignée, l'explication de PyLand. Le départ contient un guillemet oublié (SyntaxError, vue en premier car Python lit tout le fichier avant de l'exécuter) puis `Print` (NameError, vue après correction) : l'élève rencontre les deux explications de `erreurs.yaml`, l'une après l'autre. 2 critères : s'exécute sans erreur (`output.ok`), affiche « Bonjour » / « Au revoir »
    - Les deux `meta.yaml` renvoient `SyntaxError` vers la leçon 1. Les liens pour `NameError` seront ajoutés en 8C, quand la leçon sur les variables existera
    - 6 nouveaux tests automatiques (353 dans `src/main/lessons`, tous réussis) : solution réussie, départ échoué, messages dans chaque `assert`. Typecheck et lint propres
    - **Mauvaises réponses essayées avec un vrai pytest** (14 au total, test jetable supprimé) : secret effacé au lieu de commenté, commentaire vide, `#` dans un texte seulement, code cassé, tout en commentaire, guillemets simples et `#` collé (réussie à raison), une seule des deux erreurs corrigée, programme vide, une seule ligne, ordre inversé. Toutes échouent comme attendu, sauf les bonnes réponses. Limite connue : dans « tout en commentaire », le critère du commentaire est coché (`# print("Bonjour")` est un commentaire non vide), mais la leçon échoue sur l'affichage
    - Non fait : pilotage de ces deux leçons dans l'application lancée. À valider à la main : voir la liste de test donnée avec la sous-étape
  - ✅ **8B2** Chapitre 02 Variables (à valider par Patrick) : 5. Les variables, 6. Les calculs, 7. Le texte (concaténation, f-string, `len`). Dossiers `lecons/02-variables/01-variables`, `02-calculs`, `03-texte`
    - **5. Les variables** : `nom = valeur`, `print(ville)` contre `print("ville")`, changer une valeur, règles de nom, créer avant d'utiliser. Exercice : `ville` = « Paris », affichée, puis « Lyon », affichée. Critères : variable `ville` créée, affichée avec `print(ville)` deux fois, sortie « Paris » / « Lyon »
    - **6. Les calculs** : `+ - * / // %`, priorités, parenthèses, résultat rangé dans une variable (liste et non tableau : `react-markdown` n'a pas les tableaux). Exercice : avec `prix`, `quantite`, `billes`, `enfants`, afficher 24, 3 et 2, **un nombre par ligne**. Chaque critère exige la bonne ligne, **aucun nombre écrit à la main** (le 24, le 3 ou le 2 ne doivent pas figurer dans le code) et l'emploi des variables concernées (`ast`). Le message d'échec guide : `/` donne `3.4` → « utilise `//` »
    - **7. Le texte** : f-string, `+` (avec son piège des espaces et des types), `len`. Exercice : « Léa habite à Lyon » puis 3. Critères : phrase affichée, construite avec les variables (`prenom` et `ville` lues, « Léa » et « Lyon » écrits une seule fois, concaténation `+` acceptée) et `len(prenom)`
    - Les `meta.yaml` des leçons 6 et 7 renvoient `NameError` vers la leçon 5 (`lecons_liees_erreurs`) ; les liens `ZeroDivisionError` → calculs et `TypeError` → texte iront dans `erreurs.yaml` en 8C
    - 9 nouveaux tests automatiques (362 dans `src/main/lessons`, tous réussis), lint et typecheck propres
    - **Mauvaises réponses essayées avec un vrai pytest** (25, test jetable supprimé) : programme vide, valeurs écrites en dur, `print("ville")` avec guillemets, `Ville` avec majuscule, un seul affichage, variable utilisée avant d'être créée, ordre inversé, `/` au lieu de `//`, calcul avec des constantes (`print(4 * 6)`), tout sur une ligne, libellés ajoutés, quotient et reste inversés, `len("Léa")`, « Léa » réécrit dans la phrase, espaces oubliés, code cassé. Toutes échouent avec le bon message ; les vraies solutions (guillemets simples, `int(billes / enfants)`, variable intermédiaire `total`, concaténation avec `+`) réussissent. Deux défauts trouvés et corrigés pendant l'essai : `print(4 * 6)` et `len("Léa")` passaient (il faut maintenant lire les variables), et le critère « construite avec les variables » était coché dès le départ sans rien avoir écrit
    - Choix à relire : la leçon 6 refuse les libellés (« Total : 24 ») pour garder des tests simples ; l'énoncé dit « sans autre texte ». Si c'est trop strict pour des débutants, on peut accepter du texte autour du nombre
    - Non fait : pilotage des leçons dans l'application lancée. À valider à la main : voir la liste de test donnée avec la sous-étape

**Leçons à ajouter plus tard** (hors de l'étape 8, à planifier après les retours des premiers testeurs) : dictionnaires, **bases de données SQLite** (`sqlite3`), lecture et écriture de fichiers, modules et `import` (dont `random`, pour une version aléatoire du nombre secret), gestion des exceptions (`try` / `except`), classes et objets, puis les interfaces graphiques (Tkinter en version 3, PySide6 en version 4). Liste ouverte : d'autres sujets pourront s'y ajouter.

**8B0 (fait)** : `src/main/lessons/repoLessonsSolutions.test.ts` (vrai Python et vrai pytest, installé sans internet dans un environnement jetable ; ignoré sans Python ou sans `wheels/`). Pour **chaque leçon du dépôt**, trois tests séparés (un échec nomme la leçon et le critère fautif) : la solution réussit tous les critères ; le code de départ n'en réussit pas au moins un ; chaque `assert` de `tests.py` porte un message pour l'élève (détecté avec le module `ast` de Python). Il remplace la boucle unique « leçons du dépôt » de `verifier.test.ts` (qui s'arrêtait à la première leçon fautive). 3 tests par leçon d'ici là : 6 pour les 2 leçons actuelles, plus 1 test « contient des leçons ». Vérifié que la détection d'un `assert` sans message fonctionne sur un cas fautif. À relancer après chaque leçon écrite : `npx vitest run src/main/lessons/repoLessonsSolutions.test.ts` (PowerShell)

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

- **pytest hors ligne** : les fichiers d'installation de pytest sont embarqués avec PyLand (`wheels/`, non versionné, téléchargé par `npm run fetch:wheels` au build) ; l'installation dans l'environnement virtuel se fait sans internet
- **Tests de leçon** : fixtures `code`, `run(entrees)` et `output` fournies par un plugin pytest de PyLand (API validée avant l'étape 8)
- **Plan de l'étape 8** (validé) : 16 leçons en 8 chapitres, dont une leçon sur les commentaires ; recommandations adoptées par défaut : nombre secret fixé à 7 (sans `random`), licence des leçons CC BY-SA 4.0 (à confirmer avant publication), arrêt après chaque chapitre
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
| ~~Plan des premières leçons~~ | 8 | Tranché le 19 décembre 2026 : 16 leçons (voir 8A) |
| **Leçons à ajouter plus tard** : dictionnaires, SQLite, fichiers, `import`, exceptions, classes… | après 8D | Ordre et contenu à décider d'après les retours des testeurs |

## Dernière mise à jour

Étapes 1 à 7 terminées : 7A et 7B committées, **7C faite** (reprise au lancement, mode mémorisé, brouillon du code, bouton Recommencer ; à valider par Patrick, pas encore committée). Interlude du 19 décembre 2026 : barres de défilement et boîtes Ouvrir / Enregistrer / « Enregistrer ? » au thème de PyLand (à valider par Patrick, pas encore committé). Prochaine étape : 8 (rédaction des 10 à 15 premières leçons), après un plan validé (8A).
