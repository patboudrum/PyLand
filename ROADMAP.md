# Feuille de route détaillée – PyLand

Ce fichier détaille, étape par étape, ce qui est fait et ce qui vient. Il complète la feuille de route du [cahier des charges](docs/cahier-des-charges.md), qui reste la référence : en cas de désaccord, c'est le cahier des charges qui l'emporte.

**Légende** : ✅ terminé · 🔄 en cours · ⬜ à faire · ❓ à décider

**Fonctionnement** : une étape = un module. Chaque sous-étape se termine par des tests, un commit, puis un arrêt pour que Patrick teste avant de continuer. Ce fichier est mis à jour à la fin de chaque sous-étape.

> Le détail est précis pour l'étape en cours et la suivante, puis de plus en plus approximatif. Les sous-étapes lointaines sont des **propositions** à réviser quand leur tour viendra.

## Destination

Au bout de la feuille de route, PyLand réunit trois choses :

1. **L'apprentissage le plus complet possible** de Python, de Tkinter et de CustomTkinter
2. **Un concepteur d'interface complet** pour Tkinter et CustomTkinter
3. **Un IDE moderne et complet**, le mode Expert, pour l'élève qui se sent prêt à ne plus être un débutant

Tkinter et CustomTkinter sont les deux seules bibliothèques d'interface enseignées et dessinées par PyLand.

## Vue d'ensemble

| Version | Objectif | État |
| --- | --- | --- |
| **1** | IDE de base + leçons avec correction automatique | ✅ |
| 2 | Exécution pas à pas, interface qui se dévoile, projets guidés, ludification | ✅ publiée (2.0.0) |
| 3 | Leçons Tkinter et CustomTkinter, puis concepteur d'interface | 🔄 plan validé, étapes 14 à 17 |
| 4 | Mode Expert : un IDE moderne (icônes, pip, plusieurs fichiers, terminal) | ⬜ objectif validé, étapes 18 à 22 |
| 5 | Cours approfondis (Python, Tkinter, CustomTkinter) et concepteur complet | ⬜ aperçu, étapes 23 à 27 |
| Plus tard | Tuteur IA, mode enseignant, version web | ⬜ |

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
- ✅ **8B** (16 leçons écrites et validées) Rédaction chapitre par chapitre. Chaque leçon : `lecon.md` (100 à 150 mots, un exemple, « À toi de jouer »), `depart.py` commenté, `tests.py` (2 à 3 critères, message pour l'élève dans chaque `assert`), `indices.md` (piste, notion, exemple proche), `solution.py`, `meta.yaml`. Une seule notion nouvelle par leçon ; les tests jugent le résultat, pas la forme (sauf quand la forme est l'objectif : `for`, `while`, `def`, contrôlés avec `ast`) ; les leçons avec `input()` sont testées avec au moins deux jeux de réponses ; pas de `random`. **Arrêt après chaque chapitre** pour que Patrick teste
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
  - ✅ **8B3** Chapitre 03 Saisie (à valider par Patrick) : 8. Demander un texte (`input`), 9. Demander un nombre (`int(input())`). Dossiers `lecons/03-saisie/01-demander-texte`, `02-demander-nombre`
    - **8. Demander un texte** : `input("question")`, réponse rangée dans une variable, champ de saisie de la console, `input()` sans question. Exercice : demander le prénom et afficher « Bonjour, Léa ! ». Critères : `input` utilisé (`ast`), bon message pour « Léa », bon message pour « Tom » (deux exécutions de `run([...])` : une phrase écrite en dur échoue)
    - **9. Demander un nombre** : `input()` renvoie toujours un texte, `+` colle les textes (3 puis 4 → `34`), `int()`, erreur `ValueError` si l'élève tape des lettres (annoncée comme normale, protection vue plus tard). Exercice : demander deux nombres et afficher leur somme. Critères : deux `input` + `int` utilisés, somme de 3 et 4, somme de 10 et 25 puis de -5 et 2
    - **Point technique** : la fixture `run` n'ajoute pas d'écho des réponses ; la question d'`input("...")` se retrouve donc **collée au `print` suivant** dans la sortie (« Prénom ? Bonjour, Léa ! »). Les tests cherchent donc la phrase dans la sortie (`in`) et, pour les nombres, **le dernier nombre affiché** (expression régulière), ce qui laisse l'élève écrire une phrase autour du résultat. Le message d'échec cite ce que le programme a affiché (ou « n'affiche rien »)
    - Messages sur mesure : 34 au lieu de 7 → « les réponses de `input()` sont des textes, qui se collent » ; `7.0` au lieu de `7` (`float`) ; programme qui plante quand on lui répond (deuxième `input` de trop → `EOFError`, `int` sur un seul nombre → `TypeError`)
    - 6 nouveaux tests automatiques (368 dans `src/main/lessons`, tous réussis), lint et typecheck propres
    - **Mauvaises réponses essayées avec un vrai pytest** (19, test jetable supprimé) : sans `input`, prénom écrit en dur (avec ou sans `input`), `!` collé, deux `input`, virgule oubliée, sans `int` (texte collé), `int` sur un seul nombre, `float`, résultat 7 écrit en dur, produit au lieu de somme, un seul `input`. Toutes échouent avec le bon message ; les bonnes variantes (`print` à virgules, `input()` sans question, question dans un `print` séparé, phrase autour de la somme) réussissent
    - Liens à ajouter en 8C dans `erreurs.yaml` : `ValueError` et `TypeError` → leçon 9 ; les deux `meta.yaml` renvoient déjà `SyntaxError` et `NameError`
    - Non fait : pilotage dans l'application lancée (en particulier la saisie réelle dans le champ de la console). À valider à la main : voir la liste de test donnée avec la sous-étape
  - ✅ **8B4** Chapitre 04 Conditions (à valider par Patrick) : 10. Si / sinon, 11. Plusieurs cas (`elif`, `and`, `or`). Dossiers `lecons/04-conditions/01-si-sinon`, `02-plusieurs-cas`
    - **10. Si… sinon** : `if` / `else`, les six comparaisons (`==` avec ses deux signes contre `=`), `:` et indentation de 4 espaces. Le texte dit que l'éditeur décale tout seul après un `:` (règle `onEnterRules` de Monaco pour Python, **lue dans le code mais pas vue à l'œuvre**) et que Maj+Tab fait reculer (Tab insère 4 espaces : `tabSize: 4`, `insertSpaces: true` dans `CodeEditor`). Exercice : l'âge demandé (ligne `input` fournie dans le départ), « Tu es majeur. » à partir de 18, sinon « Tu es mineur. ». Critères : `if` avec `else` (`ast`), 25 et 10 ans, cas limite 17 et 18
    - **11. Plusieurs cas** : `elif` (« sinon si »), conditions testées dans l'ordre (exemple où 25 tombe dans le `else`), `and`, `or`, `not`. Exercice : une note sur 20 → « Note invalide » (< 0 ou > 20), « Très bien » (≥ 16), « Bien » (≥ 12), « Passable » (≥ 10), « Insuffisant ». Critères : `elif` utilisé (un `if` placé dans le `orelse` d'un autre), 8 notes dont toutes les valeurs limites (20, 16, 15, 12, 11, 10, 9, 0), notes invalides (21, 25, -1, -10)
    - Les tests regardent la **fin de la dernière ligne** (la question d'`input` y est collée) et exigent **une seule mention** affichée (pas deux `if` successifs qui s'additionnent)
    - Les `meta.yaml` renvoient `SyntaxError` et `NameError` ; `IndentationError` → leçon 10 sera ajouté dans `erreurs.yaml` en 8C
    - 6 nouveaux tests automatiques (374 dans `src/main/lessons`, tous réussis), lint et typecheck propres
    - **Mauvaises réponses essayées avec un vrai pytest** (19, test jetable supprimé) : `>` au lieu de `>=`, deux `if` sans `else`, tout afficher, toujours majeur, `input` sans `int`, indentation oubliée, `:` oublié, point final oublié ; cas invalide testé en dernier, sans cas invalide, plusieurs `if` successifs (plusieurs mentions), seuil 11 au lieu de 10, `and` au lieu de `or`, « Bien » testé avant « Très bien ». Toutes échouent avec le bon message ; les bonnes solutions réussissent (inversée `age < 18`, `if` imbriqué avec `0 <= note <= 20`, sans `or`)
    - **Choix à relire** : le critère « utilise `if` et `else` » est un critère de **forme** : un programme correct avec deux `if` sans `else` échoue sur ce seul critère (c'est l'objet de la leçon). Même chose pour `elif` : un programme correct avec des `if` imbriqués sans `elif` échoue sur ce seul critère
    - Non fait : pilotage dans l'application lancée (indentation automatique, erreurs `IndentationError` réelles). À valider à la main : voir la liste de test donnée avec la sous-étape
  - ✅ **8B5** Chapitre 05 Boucles (à valider par Patrick) : 12. `for` et `range`, 13. `while`. Dossiers `lecons/05-boucles/01-for-range`, `02-while`
    - **12. `for` et `range`** : `range(n)` commence à 0, `range(a, b)` exclut `b`, variable de boucle, `:` et indentation, ligne non décalée exécutée une fois après. Exercice : le nombre demandé (ligne `input` fournie), sa table de multiplication de 1 à 10, une ligne par calcul (« 7 x 1 = 7 »). Critères : `for` avec `range` (`ast`), table de 7, tables de 3 et 12 (une table écrite en dur pour 7 échoue sur le dernier critère)
    - **13. `while`** : « tant que », condition testée avant chaque tour, compteur `compteur = compteur + 1`, boucle infinie et bouton Arrêter, `total = total + nombre`. Exercice : le départ crée `total` et lit un premier nombre ; tant que le nombre n'est pas 0, ajouter au total et redemander ; afficher le total. Critères : `while` (`ast`), réponses 3, 4, 5, 0 → 12, autres séries (0 seul, 10 -2 0, -5 2 0, 1 à 8 puis 0)
    - Les tests lisent **le dernier nombre affiché** (leçon 13) ou **les trois derniers nombres de chaque ligne** (leçon 12) : la question d'`input` collée au `print` suivant ne gêne pas, car les questions du départ ne contiennent aucun chiffre (« zéro pour terminer », et non « 0 pour terminer »). `run(..., delai=3)` : une boucle infinie est signalée en 3 s par ligne d'essai
    - Messages sur mesure : `range(10)` (commence à 0), `range(1, 10)` (le 10 est exclu), résultat seul sans le calcul complet, 10 lignes attendues, `input` de trop après le 0 (`EOFError` reconnu), total jamais affiché, boucle infinie (message de `run`)
    - 6 nouveaux tests automatiques (380 dans `src/main/lessons`, tous réussis), pas de code TypeScript modifié
    - **Mauvaises réponses essayées avec un vrai pytest** (24 essais, test jetable supprimé). Leçon 12 : programme vide, table de 7 en dur, `range(10)`, `range(1, 10)`, `range(1, 6)`, `print(table * i)` seul, dix `print` sans boucle, `while` à la place de `for`, `print` hors de la boucle, code cassé, boucle infinie ; variantes correctes acceptées (virgules, `×`, titre avant la table). Leçon 13 : départ seul, oubli de redemander (boucle infinie), redemande avant d'ajouter, `if` à la place de `while`, `print` dans la boucle, `total = nombre`, `input` de trop, `input` sans `int`, `while nombre > 0`, total jamais affiché ; variantes correctes acceptées (`while True` + `break`, `+=`). Toutes échouent avec le bon message
    - **Choix à relire** : les critères « utilise `for` avec `range` » (leçon 12) et « utilise `while` » (leçon 13) sont des critères de **forme** : une table correcte écrite avec `while`, ou dix `print` sans boucle, échoue sur ce seul critère (c'est l'objet de la leçon). Dans la leçon 13, afficher le total **dans** la boucle échoue si l'utilisateur tape 0 d'emblée (« aucun nombre affiché ») ; `while True` + `break` est accepté
    - Liens `lecons_liees_erreurs` : `SyntaxError` et `NameError` comme avant ; `IndentationError` → leçon 10 en 8C
    - Non fait : pilotage dans l'application lancée (boucle infinie réelle et bouton Arrêter, saisie de plusieurs nombres dans la console). À valider à la main
  - ✅ **8B6** Chapitre 06 Listes : 14. Les listes ; chapitre 07 Fonctions : 15. Les fonctions (à valider par Patrick). Dossiers `lecons/06-listes/01-listes`, `lecons/07-fonctions/01-fonctions`
    - **Prérequis technique fait** : `run(entrees=None, delai=None, ajout=None)` dans `pyland_plugin.py`. `ajout` est ajouté (après un retour à la ligne, qui ferme un bloc resté ouvert) à une copie `_pyland_essai_<n>.py` du programme de l'élève, dans son dossier temporaire ; même sous-processus, même délai, une exécution par jeu (`entrees`, `delai`, `ajout`) ; le fixture `code` ne contient jamais l'ajout. 4 nouveaux tests avec un vrai pytest (ajout après affichage et saisie, bloc ouvert sans retour final, ajout sur plusieurs lignes ; `NameError` si la fonction manque ; une seule exécution par ajout identique ; boucle infinie dans la fonction essayée)
    - **14. Les listes** : crochets, indice qui commence à 0, `append`, `len`, `for` sur une liste. Exercice : la liste `fruits` du départ ; ajouter « kiwi », afficher le deuxième fruit, tous les fruits un par ligne, puis leur nombre. Critères : `append` utilisé et liste finale juste (`run(ajout="print(fruits)")`), deuxième fruit affiché avec un indice (`ast.Subscript`) en premier, boucle `for` + `len` + quatre fruits puis 4. Une boucle `for i in range(len(fruits))` est acceptée (seule la présence d'un `for` est exigée)
    - **15. Les fonctions** : `def`, paramètre, `return` contre `print`, appel, définition avant appel. Exercice : écrire `carre(nombre)` et afficher le carré de 8. Critères : `carre` définie avec un paramètre et un `return` valeur (`ast`), `carre(5)`, `carre(12)`, `carre(-3)`, `carre(0)` renvoient 25, 144, 9, 0 (essai par `ajout`, séparé de l'affichage de l'élève par une ligne repère), `carre` appelée dans le programme et dernière ligne affichée `64`. Messages sur mesure : `None` (print au lieu de return), fonction qui affiche elle-même, mauvais résultat attendu/obtenu, `NameError` ou `TypeError` pendant l'essai
    - Les `meta.yaml` renvoient `SyntaxError` et `NameError` ; `IndexError` → leçon 14 et `TypeError` → leçon 15 (arguments en trop ou manquants) à ajouter en 8C
    - 10 nouveaux tests automatiques (390 dans `src/main/lessons`, tous réussis), lint et typecheck propres
    - **Mauvaises réponses essayées avec un vrai pytest** (26 essais, test jetable supprimé). Leçon 14 : départ seul, liste écrite avec le kiwi sans `append`, `fruits[2]`, boucle avant l'ajout, `print(4)` en dur, `print` successifs sans boucle, `append` en double, `kiwi` sans guillemets (NameError) ; variantes acceptées (`range(len(...))`, phrase avant le nombre). Leçon 15 : programme vide, `print` sans `return`, `n + n`, deux paramètres, autre nom de fonction, fonction jamais appelée, `print(64)` en dur, `print` + `return`, appel avant la définition, boucle infinie, `return` vide, `carre(8)` sans `print`, code cassé ; variantes acceptées (`n ** 2`, affichage avant). Toutes échouent avec le bon message
    - **Choix à relire** : leçon 14, la boucle `for` est exigée sans vérifier qu'elle parcourt `fruits` ; leçon 15, un programme qui appelle `carre(8)` mais n'a pas `print` échoue sur le seul critère d'affichage. Leçon 14 : 3 critères pour 4 consignes (le dernier critère regroupe la boucle et `len`)
    - Non fait : pilotage dans l'application lancée. À valider à la main : voir la liste de test donnée avec la sous-étape
  - ✅ **8B7** Chapitre 08 Projet : 16. Le nombre secret (validée par Patrick). Dossier `lecons/08-projet/01-nombre-secret` ; secret fixé à 7, sans `random`
    - **Projet guidé** : pas de code à compléter, le départ ne contient que `secret = 7` et les trois étapes en commentaires. Le jeu répond « Trop petit » / « Trop grand » à chaque proposition, puis « Bravo » avec le nombre d'essais. Durée annoncée : 25 minutes. Les indices restent progressifs (structure `while`, détails du compteur et de la nouvelle demande, exemple proche avec un mot de passe)
    - Critères : `while`, `if`, `input` et `int` utilisés (`ast`) ; réponses justes dans l'ordre pour 7 / 3, 10, 7 / 9, 8, 5, 6, 7 (une réponse par proposition, majuscules ignorées) ; nombre d'essais annoncé (dernier nombre affiché) pour 1, 3 et 7 propositions. La question d'`input` ne contient aucun chiffre, comme dans les leçons 12 et 13
    - Messages sur mesure : `input` redemandé après « Bravo » (`EOFError`), boucle infinie, `int` oublié, ordre ou nombre de réponses faux (avec ce que le programme a affiché), nombre d'essais attendu / obtenu
    - 3 nouveaux tests automatiques (393 dans `src/main/lessons`, tous réussis), lint et typecheck propres
    - **Mauvaises réponses essayées avec un vrai pytest** (16 essais, test jetable supprimé) : départ seul, pas de compteur, « petit » et « grand » inversés, oubli de redemander (boucle infinie), `else` oublié, `input` sans `int`, `input` de trop après « Bravo », compteur qui commence à 0, nombre d'essais écrit en dur, message répété, autres mots (« Plus grand ! »), `if` sans `while`, code cassé. Toutes échouent avec le bon message ; les variantes correctes réussissent (`if` / `elif` sans `else`, `while True` avec `break` et compteur à 0, « trop petit » en minuscules)
    - **Choix à relire** : le secret est écrit `secret = 7` et le test ne le change pas (une solution qui écrit `7` en dur dans la comparaison réussit) ; les mots « Trop petit », « Trop grand » et « Bravo » sont imposés, avec « Bravo » obligatoire dès la première proposition juste. `lecons_liees_erreurs` : `SyntaxError` et `NameError` ; `TypeError` et `IndentationError` viendront en 8C
    - Non fait : pilotage dans l'application lancée. À valider à la main : voir la liste de test donnée avec la sous-étape
- ✅ **8C** Fin d'étape : liens erreurs → leçons et licence des leçons (à valider par Patrick)
  - **`erreurs.yaml`** : champ `lecon:` ajouté (23 liens) : `NameError` → variables, `IndentationError` → « Si… sinon », `UnboundLocalError` → fonctions, `ZeroDivisionError` → calculs, `IndexError` → listes, `EOFError` → demander un texte ; par cas pour `TypeError` (texte + nombre → le texte ; opération ou comparaison avec un texte tapé, multiplication d'un texte → demander un nombre ; `None` et arguments d'une fonction → fonctions ; `for` sur un nombre et `range` avec un non-entier → `for` et `range` ; `len`, indice non entier, liste + autre chose → listes) et de `ValueError` (`int` / `float` → demander un nombre ; `x not in list` → listes)
  - **`meta.yaml`** : `IndentationError: 04-conditions/01-si-sinon` ajouté aux 7 leçons de « Si… sinon » à « Le nombre secret » : sans cela, le lien `SyntaxError` (qui couvre aussi `IndentationError`) renvoyait vers la leçon 1. Dans la leçon « Si… sinon » elle-même, le lien est ignoré (on ne propose pas la leçon ouverte) : aucune leçon à revoir. Avant « Si… sinon », une ligne mal décalée renvoie encore vers la leçon 1 (pas de leçon plus adaptée)
  - **Sans lien pour l'instant** (leçons à écrire) : `KeyError`, `AttributeError`, `RecursionError`, `ImportError`, `ModuleNotFoundError`, `OSError`, `FileNotFoundError`, `PermissionError`, `UnicodeDecodeError`, et les cas `TypeError` sur les clés ou l'affectation d'un élément. À reprendre avec les leçons sur les dictionnaires, les modules, les fichiers
  - Correction (30 décembre 2026) : contrairement à ce qui était noté ici, un lien `NameError` ne couvre **pas** `UnboundLocalError` (`ancestry`, `errorExplainer.ts`) : le lien d'`erreurs.yaml` s'applique donc aussi dans les leçons
  - **Licence** : CC BY-SA 4.0 choisie par Patrick (19 décembre 2026). `lecons/LICENSE` : avis en français (copyright « Les auteurs de PyLand », à remplacer par un nom si Patrick le souhaite) + texte officiel intégral (téléchargé et relu). Copié avec `lecons/` dans l'application installée (`extraResources`), ignoré par le lecteur (seuls les dossiers sont lus). Cahier des charges et `CLAUDE.md` mis à jour
  - **Tests** : 12 nouveaux tests dans `repoErrorGuide.test.ts` (un par lien de type ou de cas, avec un vrai Python 3.13 et 3.14 ; IndentationError depuis « for et range » et depuis « Si… sinon » ; le test « sans leçon liée » utilise maintenant `KeyError`). Les liens cassés sont déjà signalés par `reader.list().problems` (test « ne signale aucun problème »)
  - Non fait : affichage du lien « Revoir la leçon » dans l'application lancée avec ces nouveaux liens (le composant existe depuis 6D, seul le contenu change). À valider à la main
- ✅ **8D** Test avec de vrais débutants et retours (principe 7 de la méthode de travail) : **travail de Patrick** ; grille préparée par Claude. Close le 30 décembre 2026
  - ✅ Guide et grille : [docs/test-debutants.md](docs/test-debutants.md) : préparation (3 à 5 testeurs, deux séances de 60 à 75 min, un dossier `--user-data-dir` par testeur, confidentialité), déroulement (observer sans aider, attendre 3 minutes avant d'intervenir), grille par testeur et par leçon (temps, clics sur Vérifier, indices, solution, erreurs, aide, difficulté, plaisir), questions d'entretien, relevé de `progression.db` en lecture seule (commande vérifiée sur une copie), points à surveiller issus des « choix à relire » de 8B, tableau de synthèse avec signaux d'alerte et décisions possibles
  - ✅ Essais par quelques personnes (30 décembre 2026). Synthèse : « tout est très bien » ; une seule demande, la remise à zéro des leçons (faite, voir plus bas). Aucune correction de leçon demandée. L'ordre des leçons suivantes reste à décider
  - ✅ Retour des premiers essais (30 décembre 2026) : « tout est très bien », il manquait seulement une remise à zéro des leçons. Bouton **« Réinitialiser la progression… »** au bas de la liste, avec confirmation (« Annuler » par défaut) : efface réussites, indices, solutions vues, brouillons et dernière leçon de **toutes** les leçons ; garde le mode et les fichiers enregistrés (remplace le choix « pas de bouton » de l'étape 7). Testé : 5 nouveaux tests (service, boîte) et essai dans l'application avec un dossier de données jetable (annuler, effacer, rouvrir, recharger). Validé par Patrick
  - Limite notée : PyLand n'enregistre ni le temps passé, ni les clics sur Vérifier, ni les erreurs rencontrées (seulement réussite, indices, solution, brouillon). Un journal local pourrait être ajouté plus tard si ces données manquent : **non fait, non demandé**

**Leçons à ajouter plus tard** (hors de l'étape 8, à planifier après les retours des premiers testeurs) : dictionnaires, **bases de données SQLite** (`sqlite3`), lecture et écriture de fichiers, modules et `import` (dont `random`, pour une version aléatoire du nombre secret), gestion des exceptions (`try` / `except`), classes et objets, puis les interfaces graphiques (Tkinter et CustomTkinter, en version 3). Liste ouverte : d'autres sujets pourront s'y ajouter.

**8B0 (fait)** : `src/main/lessons/repoLessonsSolutions.test.ts` (vrai Python et vrai pytest, installé sans internet dans un environnement jetable ; ignoré sans Python ou sans `wheels/`). Pour **chaque leçon du dépôt**, trois tests séparés (un échec nomme la leçon et le critère fautif) : la solution réussit tous les critères ; le code de départ n'en réussit pas au moins un ; chaque `assert` de `tests.py` porte un message pour l'élève (détecté avec le module `ast` de Python). Il remplace la boucle unique « leçons du dépôt » de `verifier.test.ts` (qui s'arrêtait à la première leçon fautive). 3 tests par leçon d'ici là : 6 pour les 2 leçons actuelles, plus 1 test « contient des leçons ». Vérifié que la détection d'un `assert` sans message fonctionne sur un cas fautif. À relancer après chaque leçon écrite : `npx vitest run src/main/lessons/repoLessonsSolutions.test.ts` (PowerShell)

### Avant de passer à la version 2

- ✅ Installateur Windows (`npm run build:win`) installé et testé par Patrick sur un ordinateur Windows sans Python (30 décembre 2026) : tout fonctionne
- ✅ Licence du code : LGPL 3.0 (`LICENSE` + `COPYING`, texte officiel GNU)
- ✅ Licence des leçons : CC BY-SA 4.0 (`lecons/LICENSE`)
- ✅ Retours des testeurs débutants analysés (voir 8D)

---

## Étape 9 : leçons à venir *(plan validé par Patrick le 30 décembre 2026)*

27 leçons s'ajoutent aux 16 existantes. Même méthode qu'en 8B : une notion par leçon, tests et mauvaises réponses essayées, arrêt après chaque sous-étape pour que Patrick teste. **Ne jamais renommer un dossier de leçon existant** : la progression des élèves est enregistrée sous ce nom. Les ajouts aux anciens chapitres se placent donc à la fin du chapitre, et les nouveaux chapitres commencent à 09.

- ✅ **9A** Compléter les bases (5 leçons dans les chapitres existants ; validé par Patrick)
  - `03-saisie/03` Les nombres à virgule : `float`, `round`, affichage à deux décimales
  - `05-boucles/03` Sortir d'une boucle : `while True` et `break`
  - `06-listes/02` Modifier une liste : remplacer, retirer, trier, `in`, `sum`, `min`, `max`
  - `07-fonctions/02` Plusieurs paramètres : valeurs par défaut, fonction sans `return`
  - `07-fonctions/03` Variables d'une fonction : ce qui existe dedans et dehors (`UnboundLocalError`)
  - Liens d'erreurs ajoutés : `UnboundLocalError` → variables d'une fonction, `float(...)` → nombres à virgule, `remove` d'une valeur absente → modifier une liste
  - Vérifié : tests du dépôt, et 49 réponses d'élèves (bonnes et mauvaises) essayées avec un vrai pytest. Choix à relire : dans « Modifier une liste », seule la liste finale compte (remplacer la 2e note au lieu de la 1re, puis retirer l'autre, est accepté) ; `global` est refusé dans « Les variables d'une fonction »
  - Corrigé après l'essai de Patrick : `"Accès autorisé."` (point final) était refusé dans « Sortir d'une boucle ». Dans cette leçon et dans « Plusieurs paramètres », accents, majuscules et ponctuation des messages ne comptent plus. Même assouplissement, à la demande de Patrick, dans 10 des 16 premières leçons qui jugent un message (fonction commune `simplifie` du plugin, 20 réponses contrôlées dans `repoLessonsSolutions.test.ts`)
- ✅ **9B** Chapitre 09 Le texte (2 leçons ; validé par Patrick) : transformer (`upper`, `lower`, `strip`, `replace`) ; découper (indices, `split`, `join`)
  - Liens d'erreurs : `AttributeError` (mauvais type) et affectation d'une case → transformer ; `AttributeError` sur `None` → fonctions ; position trop grande dans un texte → découper
  - Choix à relire : `strip`, `lower`, `replace`, `split` et `join` sont exigés (c'est l'objet des leçons) ; ici, majuscules et espaces comptent
- ✅ **9C** Chapitre 10 Les dictionnaires (3 leçons ; validé par Patrick) : créer, lire, modifier (`in`, `get`) ; parcourir (`items`) ; liste de dictionnaires
  - Liens d'erreurs : `KeyError` et clé impossible (`unhashable`) → créer ; « nombre de valeurs » (souvent `.items()` oublié, piste ajoutée) → parcourir
- ✅ **9D** Chapitre 11 Les modules (3 leçons ; validé par Patrick) : `import` et `random` ; `math` et `datetime` ; projet « Le nombre secret, version hasard »
  - Liens d'erreurs : import raté, nom absent d'un module, `random` mal utilisé → `random` ; calcul impossible → `math` et `datetime`. Deux explications ajoutées : `import` oublié, date qui n'existe pas
  - Vérifié : 31 réponses d'élèves (bonnes et mauvaises) dans `repoModulesLessons.test.ts`. Choix à relire : `randint`, `choice`, `math.ceil` et `.days` sont exigés ; dans le projet, `randrange(1, 101)` est accepté aussi ; `date.today()` est montré mais pas exigé (le résultat changerait chaque jour)
  - Limite connue : `randint(...)` ou `date(...)` sans import reçoit l'explication générale de `NameError`, car Python ne signale l'import oublié que pour le nom d'un module
- ✅ **9E** Chapitre 12 Prévoir les erreurs (2 leçons ; validé par Patrick) : `try` / `except` ; redemander jusqu'à une bonne réponse
  - Lien d'erreur : `try` sans `except` (explication ajoutée) → prévoir une erreur
  - Vérifié : 22 réponses d'élèves (bonnes et mauvaises) dans `repoExceptionsLessons.test.ts`. Choix à relire : `except:` tout seul est refusé (il cacherait les fautes de frappe) ; `ZeroDivisionError` est exigé dans la première leçon ; `break`, `return` et une condition dans le `while` sont tous acceptés dans la seconde
- ✅ **9F** Chapitre 13 Projet : carnet d'adresses avec menu, en mémoire (1 leçon ; validé par Patrick) : ajouter, chercher, tout afficher, quitter
  - Vérifié : 19 réponses d'élèves (bonnes et mauvaises) dans `repoCarnetLessons.test.ts`. PyLand utilise le carnet comme une personne et juge ce qui s'affiche après chaque réponse, pas la façon d'écrire (dictionnaire ou liste, avec ou sans fonctions)
  - Choix à relire : pas de « Supprimer » (`del` n'est pas enseigné) ; l'ordre des questions est imposé (nom, puis téléphone) ; un nom ajouté deux fois garde le nouveau numéro
- ✅ **9G** Chapitre 14 Les fichiers (3 leçons ; validé par Patrick) : lire (`with open`) ; écrire et ajouter ; garder un dictionnaire en JSON
  - ✅ **9G1** Un dossier durable par leçon
    - `dossier: true` dans `meta.yaml`, fichiers fournis dans `fichiers/` ; dossier de l'élève : `Documents\PyLand\Leçons\<chapitre>\<leçon>` ; boutons « Ouvrir le dossier » et Recommencer (qui répare les fichiers fournis) ; Réinitialiser ne supprime aucun fichier
    - Vérifier : un dossier neuf et jetable par exécution, `run(fichiers=...)` et `sortie.fichiers`
    - Vérifié : tests du dépôt, et application réelle pilotée avec une leçon d'essai (deux exécutions, Vérifier, Recommencer, ouverture du dossier, leçon ordinaire inchangée)
  - ✅ **9G2** Les trois leçons et les liens d'erreurs
    - Erreurs de fichiers reliées au chapitre ; explications ajoutées : mauvais mode, fichier déjà refermé, `write` d'un nombre, JSON abîmé ou vide, valeur impossible en JSON, nom donné à la place d'un fichier ouvert
    - Vérifié : 31 réponses d'élèves dans `repoFichiersLessons.test.ts`, et les trois leçons faites dans l'application réelle
    - Corrigé au passage (CSS) : une longue ligne de code élargissait le panneau de leçon, et une barre de défilement en trop apparaissait à droite de la fenêtre dans toutes les leçons
    - Choix à relire : `with open` est exigé dans la première leçon seulement ; l'encodage est jugé sur le résultat (accents lisibles), pas sur la présence de `encoding=`
- ✅ **9H** Chapitre 15 Les bases de données SQLite (4 leçons, validé) : créer une table et insérer (avec `?`) ; chercher (`SELECT`, `WHERE`, `ORDER BY`) ; modifier et supprimer ; utiliser la base depuis des fonctions
  - Bases fournies : `films.db` (leçon 2) et `stock.db` (leçon 3), remises d'origine par Recommencer
  - Explications ajoutées dans `erreurs.yaml` : `OperationalError`, `ProgrammingError`, `DatabaseError` (10 situations, vérifiées avec toutes les versions de Python installées)
  - Vérifié : 40 réponses d'élèves dans `repoSqliteLessons.test.ts`, et les quatre leçons faites dans l'application réelle
  - Choix à relire : les valeurs des `?` sont données dans une liste (`[titre, annee]`), car les tuples ne sont pas enseignés ; une phrase SQL construite avec une f-string est refusée par un titre à apostrophe ; `WHERE` et `ORDER BY` sont exigés dans la leçon 2
- ✅ **9I** Chapitre 16 Les classes (3 leçons ; validé par Patrick) : classe, `__init__` et attributs ; méthodes ; plusieurs objets dans une liste
  - Exercices : une classe `Livre` ; un `Compte` (`deposer`, `retirer` qui répond `True` ou `False`) ; un panier d'objets `Article` avec son total
  - Explications ajoutées dans `erreurs.yaml` (8 situations, vérifiées avec Python 3.13 et 3.14) : `self` oublié, `__init__` absent ou mal écrit, mauvais nombre de valeurs, classe utilisée à la place d'un objet, attribut inconnu, crochets sur un objet
  - Vérifié : 49 réponses d'élèves dans `repoClassesLessons.test.ts`, et les trois leçons faites dans l'application réelle
  - Choix à relire : un autre nom que `self` est accepté ; on peut retirer tout le solde ; les informations des livres doivent être lues dans les objets, pas réécrites ; `__str__` et l'héritage ne sont pas enseignés
- ✅ **9J** Chapitre 17 Projet final : le carnet d'adresses enregistré dans SQLite (1 leçon ; validé par Patrick) : ajouter, chercher, tout afficher, supprimer, quitter
  - PyLand utilise le carnet comme une personne, le ferme, puis le relance avec la base qu'il a laissée. Ajouté pour cela : `run(fichiers=...)` accepte aussi des octets (fichier binaire)
  - Vérifié : 31 réponses d'élèves dans `repoProjetFinalLessons.test.ts`, et la leçon faite dans l'application réelle (deux lancements, puis Vérifier)
  - Choix à relire : fonctions ou classe, au choix de l'élève ; le fichier `carnet.db`, la table `contacts` et ses colonnes `nom` et `telephone` sont imposés ; un nom ajouté deux fois garde le nouveau numéro ; la liste est par ordre alphabétique ; un nom avec apostrophe est essayé

**À développer dans PyLand avant certaines leçons**

- ✅ Avant 9D : pouvoir fixer le hasard pendant la vérification (`run(avant=...)` : lignes exécutées avant le programme de l'élève, sans lui donner leurs variables)
- ✅ Avant 9G : un dossier durable par leçon (fait en 9G1). Avant, Exécuter lance le code d'une leçon dans un dossier temporaire supprimé à la fin : un fichier ou une base créés par l'élève disparaissent aussitôt. Prévoir aussi des fichiers fournis avec la leçon, et un dossier propre à chaque exécution de test

**Erreurs à relier à leur leçon au fur et à mesure** (`erreurs.yaml`)

| Erreur | Leçon à venir |
| --- | --- |
| ~~`UnboundLocalError`~~ | fait en 9A |
| ~~`AttributeError`~~ | fait en 9B (cas d'un module : fait en 9D) |
| ~~`KeyError`, `TypeError` sur les clés~~ | fait en 9C |
| ~~`ImportError`, `ModuleNotFoundError`, cas `random` et `math` de `ValueError` / `IndexError`~~ | fait en 9D |
| ~~`OSError`, `FileNotFoundError`, `PermissionError`, `UnicodeDecodeError`~~ | fait en 9G |
| ~~Erreurs de `sqlite3`~~ | fait en 9H |
| `RecursionError` | aucune leçon prévue |

**Écarté volontairement pour l'instant** : tuples et ensembles en leçon à part, compréhensions de liste, récursivité, héritage, modules écrits par l'élève (PyLand n'ouvre qu'un fichier à la fois), `pip`. Tkinter reste en version 3. *Mise à jour du 1er janvier 2027 : ces sujets sont maintenant prévus en version 5, étape 23.*

---

## Version 2 : apprendre à comprendre le code *(plan validé par Patrick le 31 décembre 2026)*

### ✅ Étape 10 : exécution pas à pas

- ✅ **10A. Le moteur** (rien de visible dans l'interface)
  - debugpy 1.8.23 livré avec PyLand (`wheels/`, 3,4 Mo, variante indépendante du système) et installé **sans internet** dans le même environnement que pytest ; l'environnement des élèves déjà installés est recréé une fois, automatiquement
  - `src/main/python/stepper/` : `startStepping` lance le programme avec `startRun` (même console, même `input()`, même arrêt), s'arrête devant chaque ligne et donne les variables ; `step()` entre dans les fonctions de l'élève, jamais dans Python, une bibliothèque ou un autre fichier de l'élève ; `resume()` va jusqu'au bout
  - Lanceur `pyland_step.py` : les messages d'erreur sont identiques à ceux d'Exécuter (debugpy seul ajoute une trentaine de lignes internes)
  - Testé avec le vrai debugpy : avance et variables (Python 3.13 et 3.14), fonctions, `input()`, erreurs, `sys.exit`, arrêt pendant une pause, une boucle infinie ou une saisie, Tkinter, chemins avec accents et crochets
  - Non testé : macOS et Linux, application empaquetée
- ✅ **10B. Les commandes**
  - Bouton « Pas à pas » (F10) à côté d'Exécuter ; pendant l'exécution : « Ligne suivante » (F10), « Continuer » et « Arrêter » (F5)
  - La ligne qui va s'exécuter est surlignée en jaune ; un message dans l'en-tête de la console dit où en est le programme ; le curseur revient dans le champ de saisie quand une ligne attend une réponse
  - Code non modifiable pendant ce temps (« Arrête le programme pour modifier ton code. »)
  - Première utilisation : préparation annoncée, « Arrêter » répond tout de suite
  - Testé : règles et boutons (tests automatiques), parcours complet en pilotant l'application (préparation, arrêt, `input()`, fonction, erreur expliquée, boucle infinie, Exécuter inchangé)
- ✅ **10C. Le panneau Variables**
  - À droite du code, visible seulement pendant le pas à pas ; nom et valeur, type en français dans l'infobulle
  - Ce que la dernière ligne a créé ou changé est en jaune, comme la ligne en cours ; dans une fonction, ses variables (« Dans carre ») sont séparées de celles du programme
- ✅ **10D. Le confort**
  - Points d'arrêt : un clic à gauche d'un numéro de ligne pose ou retire un point rouge (refusé sur une ligne vide ou un commentaire) ; il suit la ligne quand le code change ; « Continuer » s'y arrête, Exécuter l'ignore ; non enregistrés
  - « Passer la fonction » : exécute la ligne sans entrer dans les fonctions qu'elle appelle
  - Contenu des objets de l'élève dans le panneau Variables (`self`, `nom = 'Mia'`), attribut changé en jaune ; un seul niveau
  - Commandes déplacées de l'en-tête vers une barre au-dessus du code : le nom du fichier reste lisible

### ✅ Étape 11 : interface qui se dévoile *(plan validé par Patrick le 31 décembre 2026)*

- ✅ **11A. La leçon « Voir ton programme avancer »** (`05-boucles/04-pas-a-pas`)
  - Présente Pas à pas, Ligne suivante, le panneau Variables et Continuer ; le bouton reste visible pour tous jusqu'à la 11B
  - Exercice : une tirelire dont le total est faux sans aucune erreur (`total = 0` dans la boucle) ; seul le résultat est jugé, pas l'usage du pas à pas
  - Testé : bonnes et mauvaises réponses (`repoBouclesLessons.test.ts`), parcours complet en pilotant l'application
- ✅ **11B. Le déblocage** : `debloque: [pas-a-pas]` dans cette leçon
  - Débloqué dès que l'élève ouvre la leçon, ou s'il a déjà réussi une leçon placée après elle ; acquis ensuite, effacé par « Réinitialiser la progression »
  - Verrouillé (mode Apprendre) : bouton absent, F10 sans effet, pas de point d'arrêt ; en mode Créer, l'outil est toujours visible
  - Message unique au déblocage ; l'outil reste visible si la leçon qui le débloque est absente ou illisible ; nom d'outil inconnu signalé
  - Rien de nouveau dans la base : le déblocage se déduit des leçons ouvertes et réussies, déjà enregistrées
  - Testé : règle et boutons (tests automatiques), parcours complet en pilotant l'application (verrouillé, Créer, déblocage, relancement, réinitialisation)

### ✅ Étape 12 : projets guidés *(plan validé par Patrick le 31 décembre 2026)*

- ✅ **12A. Le mécanisme**, validé par Patrick le 31 décembre 2026
  - Une leçon peut être découpée en étapes (`etapes` dans `meta.yaml`, un sous-dossier `etape-1/`, `etape-2/`… par étape) ; les leçons ordinaires ne changent pas
  - Étape en cours : consigne, critères, indices et solution ; étapes réussies repliées ; étapes suivantes : le titre seulement
  - Une étape réussie ouvre la suivante et le reste ; si le programme la casse ensuite, PyLand le signale
  - Étapes réussies et aide ouverte enregistrées par étape (base en version 3), effacées par Réinitialiser
  - Testé : règles, lecture, base, vrai pytest, parcours complet en pilotant l'application, avec un petit projet d'exemple non livré aux élèves
- ✅ **12B. La calculatrice** (`08-projet/02-calculatrice`), validée par Patrick le 31 décembre 2026
  - 4 étapes : addition ; `-`, `*` et `/` ; division par zéro et opération inconnue ; recommencer jusqu'à `fin`
  - Questions dans le même ordre du début à la fin : premier nombre, deuxième nombre, opération, puis « Entrée pour continuer, ou fin ». Une étape ajoute au plus une question, à la fin
  - Le chapitre 8 s'appelle maintenant « Premiers projets » (son dossier ne change pas)
  - Testé : solution de chaque étape, et 24 réponses d'élèves, bonnes et mauvaises (`repoCalculatriceLessons.test.ts`)
- ✅ **12C. Les projets existants** au même format, validés par Patrick le 31 décembre 2026 (dossiers inchangés : un projet déjà réussi le reste)
  - Nombre secret (chapitre 8), 3 étapes : répondre à une proposition ; rejouer jusqu'à trouver ; compter les essais
  - Carnet d'adresses (chapitre 13), 3 étapes : le menu ; ajouter et afficher ; chercher
  - Carnet SQLite (chapitre 17), 4 étapes : le menu ; ranger dans la base (et la retrouver en relançant) ; chercher ; supprimer
  - Chaque étape a ses propres indices ; `depart.py` ne liste plus les étapes
  - Testé : solution de chaque étape ; réponses d'élèves des trois projets (14 nouvelles pour le nombre secret, `repoNombreSecretLessons.test.ts`)

### ✅ Étape 13 : ludification légère *(plan validé par Patrick le 31 décembre 2026)*

Limites : pas de points, de niveaux, de classement, de son ni de fenêtre qui interrompt ; tout reste dans le panneau des leçons (rien en mode Créer). Demander de l'aide n'est jamais pénalisé.

- ✅ **13A. La carte du parcours** : la liste des leçons devient la carte. En haut, barre d'avancement et bouton Continuer (prochaine leçon non réussie) ; avancement par chapitre, chapitres terminés repliés ; étape en cours des projets commencés ; aucune leçon verrouillée. Base inchangée
  - Continuer propose la leçon où l'élève s'est arrêté, sinon la première non réussie après elle, sinon une leçon sautée
  - Un chapitre que l'élève déplie ou replie lui-même le reste jusqu'à la fermeture de PyLand, ou jusqu'à ce que le chapitre soit terminé
  - Testé : règles et affichage (tests automatiques), début, milieu, fin de parcours et réinitialisation en pilotant l'application
- ✅ **13B. Les jours d'apprentissage** : un jour compte dès qu'une vérification réussit (leçon ou étape, même déjà réussie). Jours de suite et total, qui ne baisse jamais ; aucun message négatif quand la série s'arrête. Nouvelle table (une ligne par jour), dates de réussite déjà enregistrées reprises
  - Une ligne discrète sous la barre d'avancement ; rien tant qu'aucun jour ne compte. La série n'est montrée qu'à partir de 2 jours, et reste affichée le lendemain tant que la journée n'est pas finie
  - Un jour va de minuit à minuit, à l'heure de l'ordinateur
  - Testé : règles, enregistrement et reprise d'une ancienne base (tests automatiques) ; étape déjà réussie refaite et réinitialisation en pilotant l'application
- ✅ **13C. Quelques badges** : Premier pas (première leçon), Bases solides (chapitres 1 à 7), Bâtisseur (premier projet), Détective (leçon du pas à pas), Archiviste (chapitres Fichiers et SQLite), Persévérant (réussite après au moins 5 essais ratés), Régulier (7 jours au total), Parcours complet (toutes les leçons). Annonce en une ligne sous « Bravo » ; badges acquis pour de bon
  - Liste repliée sous le bouton Continuer (« Badges : 2 sur 8 ») : badges obtenus cochés, autres avec leur but
  - Les badges déjà mérités sont donnés sans annonce au premier lancement
  - Essai raté : vérification qui n'apporte ni réussite ni nouvelle étape, ou qui dépasse la limite de temps ; compté par leçon (par projet entier) jusqu'à sa réussite
  - Testé : règles, enregistrement, vraies leçons du dépôt (tests automatiques) ; reprise d'une ancienne base, cinq échecs puis réussite, réinitialisation en pilotant l'application
- Réinitialiser la progression efface aussi les jours et les badges

### ✅ Publication de la version 2.0.0

- ✅ Numéro de version 2.0.0, installateur construit (`dist/pyland-2.0.0-setup.exe`)
- ✅ Application empaquetée (`dist/win-unpacked`) pilotée : reprise d'une progression de la 1.1.0, vérification, badges, pas à pas, réinitialisation
- ✅ Installateur lancé et essayé par Patrick (1er janvier 2027) : tout fonctionne
- ✅ Mise en ligne sur GitHub (étiquette `v2.0.0`, page de version avec l’installateur)

## Version 3 : créer des fenêtres *(plan validé par Patrick le 1er janvier 2027)*

Les leçons viennent avant le concepteur : l'élève comprend alors le code que l'outil écrit. Tkinter d'abord (fourni avec Python), puis CustomTkinter, qui reprend les mêmes idées avec un aspect moderne.

Essai préalable (1er janvier 2027) : CustomTkinter 6.0.0 (licence MIT, environ 450 Ko à télécharger avec ses dépendances) s'installe sans internet et fonctionne avec Python 3.13 (Tk 8.6) et 3.14 (Tk 9.0). Un test peut remplir un champ, cliquer sur un bouton et lire le résultat sans afficher de fenêtre. Liste des changements de la 6.0.0 introuvable : écrire les leçons en essayant cette version, pas d'après d'anciens tutoriels.

### ✅ Étape 14 : Tkinter

- ✅ **14A. Préparer PyLand** : Vérifier sait tester une fenêtre ; une erreur dans un bouton est expliquée tout de suite, fenêtre encore ouverte (aujourd'hui elle ne l'est jamais : le programme se termine avec le code 0) ; pas à pas vérifié avec les fenêtres
  - Vérifier : fixture `fenetre` (écrire dans un champ, cliquer, lire ce que montre la fenêtre, invisible) ; messages automatiques pour les oublis courants ; Python sans Tkinter signalé sans compter la réponse comme fausse
  - Erreur de bouton : explication et ligne surlignée en moins d'une seconde ; elle reste après la fermeture ou Arrêter
  - Pas à pas : message quand le programme attend que l'élève utilise sa fenêtre
  - Corrigé au passage : le titre d'une longue explication était caché par le défilement de la console
  - Testé avec Python 3.13 et 3.14, et en pilotant l'application ; CustomTkinter 6.0.0 essayé à la main avec le même outil (tests automatiques à l'étape 15, quand la bibliothèque sera livrée)
- ✅ **14B. Chapitre 18, « Des fenêtres avec Tkinter »** (5 leçons) : ouvrir une fenêtre ; placer avec `grid` ; réagir à un bouton ; lire un champ de saisie ; cases à cocher et choix. Explications des erreurs de Tkinter dans `erreurs.yaml`
  - Exercices : fenêtre de bienvenue, façade de télécommande, lampe, convertisseur d'euros en dollars, commande de pizza
  - Pas de `global`, de `lambda` ni de classe ; `grid` partout, `pack` seulement cité ; éléments classiques, sans `ttk`
  - Erreurs : nouveau type `TclError` (10 cas), et 8 cas pour `AttributeError` et `TypeError`, vérifiés avec Python 3.13 et 3.14
  - Ajouté à la demande de Patrick : message « Tu y es presque » quand un texte imposé diffère d'une ou deux lettres ; leçon `07-fonctions/04` « Avec ou sans parenthèses ? » (fonction donnée ou lancée), avec 3 cas d'erreurs
  - Corrigé au passage : Vérifier annonçait une erreur qui n'existait pas après `fenetre.title = "..."`

### ✅ Étape 15 : CustomTkinter

- ✅ **15A. Livrer la bibliothèque avec PyLand** : disponible sans internet pour Exécuter, le pas à pas, Vérifier et l'autocomplétion, sans modifier le Python de l'élève
  - Dossier `bibliotheques/` (1,7 Mo, licences comprises) préparé par `npm run fetch:wheels` et donné au programme par `PYTHONPATH` : rien à installer, aucune attente
  - La version de PyLand passe avant celle que l'élève aurait installée (choix de Patrick)
  - Vérifier reconnaît aussi les menus déroulants de CustomTkinter
  - Testé avec Python 3.13 et 3.14, et dans l'application empaquetée sous Windows ; pas sous macOS ni Linux
- ✅ **15B. Chapitre 19, « Des interfaces modernes »** (4 leçons) : passer de Tkinter à CustomTkinter, en clair et en sombre ; couleurs et polices ; cadres et fenêtre qui s'étire ; interrupteurs, curseurs et menus. Une leçon précise qu'en dehors de PyLand il faut `pip install customtkinter`
  - Pas de forme `class App(ctk.CTk)` : elle demande l'héritage, que PyLand n'enseigne pas
  - Exercices : moderniser la lampe du chapitre 18, carte de visite, messagerie en deux cadres, fenêtre de réglages (mode sombre, volume, langue)
  - Couleurs : noms anglais, codes `#rrggbb` seulement cités ; couple de couleurs (mode clair, mode sombre)
  - Vérifier sait choisir dans un menu, déplacer un curseur, et lire couleurs, police, mode, cadres et colonnes qui s'étirent
  - Erreurs : 12 nouveaux cas, vérifiés avec Python 3.13 et 3.14 ; `set_appearance_mode("sombre")` n'affiche aucune erreur : c'est Vérifier qui le signale
  - Fenêtres regardées en clair, en sombre et à 150 % sous Windows
- ✅ **15C. Publication de la version 2.1.0** : les 10 leçons (chapitres 18 et 19, et `07-fonctions/04`), sans attendre le concepteur
  - ✅ Numéro de version 2.1.0, README et captures, installateur construit (`dist/pyland-2.1.0-setup.exe`)
  - ✅ Application empaquetée pilotée : progression de la 2.0.0 et badges repris, 9 leçons de fenêtres ouvertes, bonnes et mauvaises réponses, Exécuter, pas à pas, erreur de bouton, autocomplétion
  - Corrigé au passage : Vérifier acceptait un volume affiché sans `int()`, car son curseur donnait `70` au lieu de `70.0`
  - À surveiller : sur une machine très chargée, la première suggestion pour CustomTkinter peut dépasser la limite de 3 s et ne pas s'afficher ; les suivantes sont normales
  - ✅ Installateur lancé et essayé par Patrick (1er janvier 2027) : tout fonctionne
  - ✅ Mise en ligne sur GitHub (étiquette `v2.1.0`, page de version avec l’installateur)

### ✅ Étape 16 : le concepteur d'interface

- ✅ **16A. Le moteur** (rien de visible dans l'interface) : d'une interface dessinée vers un code Python lisible, pour Tkinter ou CustomTkinter, et retour
  - 6 éléments pour les deux bibliothèques (texte, bouton, champ, case, choix unique, cadre), et 3 pour CustomTkinter (interrupteur, curseur, menu déroulant)
  - La zone est relue sans exécuter le code ; une petite retouche à la main est acceptée, le reste est refusé avec le numéro de la ligne
  - Contrôles en français : noms, cases occupées deux fois, réglages, groupes de choix
  - Testé : 1 000 dessins au hasard écrits puis relus à l'identique ; 50 vraies fenêtres comparées à leur dessin avec Python 3.13 et 3.14 (sous Windows)
  - À la charge de 16C : une fonction donnée à un bouton doit exister au-dessus de la zone (le moteur ne le vérifie pas)
- ✅ **16B. Le dessin** (plan validé)
  - ✅ **16B1. La grille** : « Nouvelle fenêtre » (Tkinter ou CustomTkinter), affichage Code / Dessin, palette, glisser-déposer, déplacement, suppression, lignes et colonnes, clavier
    - Le code reste la seule source : chaque geste réécrit la zone, le dessin est relu depuis le code ; les points d'arrêt et Ctrl+Z (dans le code) sont gardés
    - Testé en pilotant l'application, à la souris et au clavier, avec les deux bibliothèques
  - ✅ **16B2. Les propriétés** : panneau de droite (nom, texte, couleurs, police, place, réglages propres à chaque élément et à la fenêtre)
    - Le nom Python du réglage est montré à côté du nom français ; une valeur refusée est expliquée pendant la frappe (« En Python, cette couleur s'écrit « red » »)
    - Renommer un élément encore utilisé dans le code : PyLand prévient et donne les lignes, comme pour une suppression
    - Lignes et colonnes de la fenêtre : on peut les faire s'étirer
    - La fonction d'un bouton (`command`) est gardée si elle est dans le code, mais se choisira avec 16C
- ✅ **16C. Le lien avec le code** (plan validé)
  - ✅ **16C1. Voir le code en dessinant** : affichage « Les deux », lignes de l'élément, de la ligne, de la colonne ou de la fenêtre choisis allumées en bleu
    - Code à droite du dessin si la fenêtre de PyLand fait au moins 1400 pixels de large, sinon dessous ; il reste modifiable, et le dessin suit
    - Testé en pilotant l'application, aux deux tailles
  - ✅ **16C2. La fonction qui réagit au clic** : champ « Fonction » dans les propriétés (aucune, une fonction déjà écrite, ou une nouvelle, avec un `print`, au-dessus de la zone)
    - Un curseur ou un menu déroulant envoie sa valeur : la fonction créée a un paramètre
    - Avertissement, sans rien bloquer, si la fonction manque, est écrite sous la zone ou n'a pas les bons paramètres
    - Retirer le lien ou l'élément ne supprime jamais la fonction de l'élève
    - Testé avec de vraies fenêtres (chaque élément lance sa fonction) et en pilotant l'application, avec les deux bibliothèques
- ✅ **16D. L'usage réel** (plan validé)
  - ✅ **16D1. Annuler, enregistrer, rouvrir** : Ctrl+Z, Ctrl+Y et boutons Annuler / Rétablir dans le dessin (un seul historique, celui du code) ; un fichier qui contient une fenêtre dessinée s'ouvre en « Les deux »
    - Testé en pilotant l'application : dessiner, annuler, enregistrer, retoucher le fichier dans un autre éditeur, relancer PyLand, rouvrir, continuer, exécuter et cliquer dans la vraie fenêtre
  - ✅ **16D2. Les cadres** : cadre dans la palette, éléments glissés d'une grille à l'autre, cadres imbriqués, lignes et colonnes d'un cadre, confirmation avant de supprimer un cadre non vide
    - Chaque cadre montre ses cases et ses numéros ; il se prend par une case vide et emporte son contenu. Les flèches déplacent un élément dans sa grille, sans changer de cadre
    - Corrigé au passage : F5, Ctrl+Z et les autres raccourcis ne sont plus arrêtés par l'élément qui a le focus
    - Testé en pilotant l'application, avec les deux bibliothèques

Choix validés :
- Un seul fichier `.py`, avec une zone « interface » protégée que seul le concepteur modifie ; l'élève écrit ses fonctions à côté. Le concepteur relit cette zone pour rouvrir le dessin ; s'il ne la reconnaît pas, il le dit et n'y touche pas
- Placement dans une grille (`grid`), pas de placement libre au pixel
- Pas de commentaire dans la zone : il est refusé avec un message, jamais effacé en silence
- La bibliothèque se choisit à la création du dessin, sans conversion ensuite
- En mode Créer, puis aussi en mode Apprendre une fois débloqué par la leçon de 17A ; « Nouvelle fenêtre » crée toujours un nouveau programme
- Case occupée : dépôt refusé. Élément encore utilisé dans le code : PyLand prévient et donne les lignes, sans modifier le code de l'élève
- Une seule fenêtre par programme. Le dessin est une approximation ; Exécuter montre le vrai rendu

À prévoir dès 16A : pouvoir ajouter plus tard d'autres éléments et d'autres fenêtres sans refaire le moteur (concepteur complet, étape 26).

### ✅ Étape 17 : projets et publication

- ✅ **17A. Chapitre 20, « Dessiner ses fenêtres »** (plan validé)
  - ✅ **17A1. Le concepteur en mode Apprendre, et sa leçon** : outil débloqué par « Dessiner une fenêtre » (un champ, un bouton, un texte et sa fonction)
    - En mode Apprendre, la barre Code / Dessin / Les deux n'apparaît que si le programme contient une fenêtre dessinée ; « Nouvelle fenêtre » reste en mode Créer
    - La disposition suit la place disponible à côté de la leçon : code à droite, en dessous, ou en dessous sur toute la largeur
    - La leçon se réussit aussi sans le dessin : PyLand juge la fenêtre
    - Testé en faisant la leçon dans l'application, à trois tailles de fenêtre
  - ✅ **17A2. Projet guidé, « Le carnet en fenêtre »** (CustomTkinter + SQLite), 4 étapes : dessiner la fenêtre, ajouter et afficher, chercher, supprimer. La liste des contacts est un simple texte, un contact par ligne (choix de Patrick)
    - Ajouté au plan : un nom vide n'ajoute rien et affiche « Écris un nom »
    - Ouvrir ce projet débloque aussi le concepteur, pour qui n'a pas ouvert la leçon précédente
    - Le nom et le téléphone sont reconnus à leur place dans la fenêtre, pas à l'ordre du code ; un carnet écrit à la main avec Tkinter est accepté
    - Testé avec 32 réponses d'élèves, et en validant les quatre étapes dans l'application
- ✅ **17B. Publication de la version 3.0.0** : le concepteur et le chapitre 20
  - ✅ Numéro de version 3.0.0, README et captures, installateur construit (`dist/pyland-3.0.0-setup.exe`)
  - ✅ Application empaquetée pilotée : progression de la 2.1.0 et badges repris, projet du chapitre 20 vérifié, fenêtre dessinée à la souris, fonction créée, Exécuter et Arrêter, autocomplétion
  - Corrigé au passage : quand le curseur était dans le code, cliquer sur un élément du dessin allumait ses lignes sans les amener à l'écran
  - ✅ Installateur lancé et essayé par Patrick (1er janvier 2027) : tout fonctionne
  - ✅ Mise en ligne sur GitHub (étiquette `v3.0.0`, page de version avec l’installateur)

## Version 4 : le mode Expert *(objectif validé par Patrick le 1er janvier 2027, détail à valider étape par étape)*

Remplace le concepteur PySide6, abandonné : une deuxième bibliothèque d'interface compliquerait PyLand et risquerait de casser l'existant. Qui veut PySide6 l'installe avec pip et utilise Qt Designer, fourni avec elle.

But : quand l'élève se sent prêt, il passe dans un IDE moderne et complet, qui lui montre qu'il n'est plus un débutant.

### ⬜ Étape 18 : le mode et son apparence

- ⬜ **18A. Troisième mode, « Expert »** : sans panneau de leçon (comme Créer), boutons en icônes ; chaque icône a une infobulle avec son nom et son raccourci, et un nom lisible par un lecteur d'écran
- ⬜ **18B. Une interface plus dense** : plus de place pour le code ; erreurs toujours expliquées en français, mais repliées sous le message de Python

Choix validés :
- Accès libre : aucune leçon à réussir pour l'activer, et retour possible à tout moment vers Apprendre ou Créer
- Les modes Apprendre et Créer gardent leurs boutons avec texte
- Le pas à pas et le concepteur y sont toujours visibles, comme en mode Créer

### ⬜ Étape 19 : installer des paquets avec pip

- ⬜ **19A. Le moteur** : installer, lister, désinstaller, dans un processus séparé et arrêtable ; erreurs expliquées (pas d'internet, paquet inconnu, paquet incompatible)
- ⬜ **19B. Le panneau Paquets**, et l'autocomplétion des paquets installés
- À vérifier avec PySide6 : installation, programme lancé depuis PyLand, Qt Designer

### ⬜ Étape 20 : travailler sur plusieurs fichiers

L'étape la plus risquée : PyLand est bâti autour d'un seul document (enregistrement, brouillons, pas à pas, points d'arrêt, fermeture). Plan détaillé obligatoire avant de coder.

- ⬜ **20A. Plusieurs documents ouverts** : les onglets
- ⬜ **20B. L'explorateur** : ouvrir un dossier, créer, renommer, supprimer
- ⬜ **20C. Un projet de plusieurs fichiers** : `import` entre ses propres fichiers, pas à pas et points d'arrêt dans chacun, recherche dans le dossier

### ⬜ Étape 21 : les outils d'un IDE complet

- ⬜ **21A. Problèmes signalés pendant la frappe** (Pyright), aller à la définition, renommer partout
- ⬜ **21B. Terminal intégré**
- ⬜ **21C. Palette de commandes et onglet Paramètres**, dont le choix entre les bibliothèques de PyLand et celles de l'élève (idée de Patrick ; un seul endroit à changer : `src/main/python/libraries.ts`, et l'ordre de `extraPaths` pour l'autocomplétion)

### ⬜ Étape 22 : publication de la version 4.0.0

## Version 5 : aller au bout des cours et du concepteur *(aperçu, à valider)*

Après la version 4, car certaines leçons ont besoin de ses outils (modules écrits par l'élève, pip). Chaque élément de fenêtre ajouté au cours l'est aussi au concepteur.

- ⬜ **Étape 23. Python approfondi** : tuples et ensembles, compréhensions de liste, fonctions avancées (`*args`, `lambda`), récursivité, héritage, générateurs et décorateurs, annotations de types, ses propres modules, installer un paquet, écrire ses tests
- ⬜ **Étape 24. Tkinter approfondi** : boîtes de message, menus, zone de texte et listes, dessin (`Canvas`), images, clavier et souris, `after`, plusieurs fenêtres, `ttk`
- ⬜ **Étape 25. CustomTkinter approfondi** : onglets, cadre qui défile, barre de progression, images, thèmes, application écrite en classe (`class App(ctk.CTk)`)
- ⬜ **Étape 26. Concepteur complet** : tous les éléments vus dans les cours, menus, images, plusieurs fenêtres
- ⬜ **Étape 27. Grand projet final et publication de la version 5.0.0**

## Plus tard *(sans ordre)*

- ⬜ Tuteur IA optionnel qui pose des questions plutôt que de donner la réponse
- ⬜ Mode enseignant : classes, assignation de leçons, suivi de la progression
- ⬜ Version web pour les premières leçons (Pyodide, sans Tkinter)

---

## Décisions récentes

**1er janvier 2027**

- **PySide6 abandonné** : PyLand se concentre sur Tkinter et CustomTkinter
- **Version 4 = mode Expert** : troisième mode, en accès libre, avec des icônes et les outils d'un vrai IDE
- **Destination du projet** précisée (voir en haut de ce fichier) ; version 5 ajoutée pour compléter les cours et le concepteur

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
| ~~Licence des leçons~~ | fin de la version 1 | Tranché le 19 décembre 2026 : CC BY-SA 4.0 |
| ~~Plan des premières leçons~~ | 8 | Tranché le 19 décembre 2026 : 16 leçons (voir 8A) |
| ~~Leçons à ajouter plus tard~~ : dictionnaires, SQLite, fichiers, `import`, exceptions, classes… | après l'installateur | Fait à l'étape 9 ; la suite est en version 5 |
| **Où pip installe-t-il les paquets ?** | 19 | Dans le Python de l'ordinateur (utilisables aussi hors de PyLand), ou dans un environnement à part (le Python de l'élève reste intact) |
| **Paquets déjà livrés par PyLand** (CustomTkinter, darkdetect, packaging) : la version de PyLand passe avant celle installée avec pip | 19 | Le dire dans le panneau Paquets, ou avancer le réglage prévu en 21C |
| **Git dans le mode Expert** | 21 | Rien, ou un panneau simple (enregistrer une version, voir l'historique) |

## Dernière mise à jour

1er janvier 2027 : plan de 16A validé ; 16A faite (moteur du concepteur) et validée. Plan de 16B validé ; 16B1 faite (la grille) et validée. 16B2 faite (les propriétés) et validée. Plan de 16C validé ; 16C1 faite (dessin et code ensemble) et validée. 16C2 faite (la fonction qui réagit au clic) et validée. Plan de 16D validé ; 16D1 faite (annuler, rouvrir) et validée. 16D2 faite (les cadres) et validée : étape 16 terminée. Plan de 17A validé ; 17A1 faite (le concepteur en mode Apprendre et sa leçon) et validée. 17A2 faite (projet guidé, le carnet en fenêtre) et validée : 17A terminée. 17B faite et validée ; **version 3.0.0 publiée** : étape 17 et version 3 terminées.

1er janvier 2027 : feuille de route révisée. PySide6 abandonné, version 4 consacrée au mode Expert, version 5 ajoutée. Prochaine étape inchangée : 16 (le concepteur).

1er janvier 2027 : plan de la version 3 validé (étapes 14 à 17, avec CustomTkinter). 14A faite et validée. 14B faite et validée. Plan de 15A validé ; 15A faite et validée. Plan de 15B validé ; 15B faite et validée. Plan de 15C validé ; **version 2.1.0 publiée** : étapes 14 et 15 terminées.

31 décembre 2026 : **version 2 commencée** ; plan des étapes 10 à 13 validé ; 10A faite (moteur du pas à pas) et validée ; 10B faite (boutons et ligne surlignée) et validée ; 10C faite (panneau Variables) et validée ; 10D faite (points d'arrêt, « Passer la fonction », contenu des objets) et validée : étape 10 terminée. Plan de l'étape 11 validé ; 11A faite (leçon du pas à pas) et validée ; 11B faite (déblocage) et validée : étape 11 terminée. Plan de l'étape 12 validé ; 12A faite (projets en étapes) et validée ; 12B faite (la calculatrice) et validée ; 12C faite (projets existants en étapes) et validée : étape 12 terminée. Plan de l'étape 13 validé ; 13A faite (carte du parcours) et validée ; 13B faite (jours d'apprentissage) et validée ; 13C faite (badges) et validée : étape 13 terminée. 1er janvier 2027 : **version 2.0.0 publiée**.

31 décembre 2026 : étapes 1 à 8 terminées (8D close), bouton « Réinitialiser la progression » validé. Installateur Windows testé sur un ordinateur sans Python : **version 1 complète**. Plan des leçons à venir (étape 9) validé ; 9A faite et validée ; 9B faite et validée ; 9C faite et validée ; 9D faite et validée ; 9E faite et validée ; 9F faite et validée ; 9G faite (dossier durable par leçon et chapitre 14) et validée ; 9H faite (chapitre 15, SQLite) et validée ; 9I faite (chapitre 16, les classes) et validée ; 9J faite (chapitre 17, projet final) et validée : étape 9 terminée.
