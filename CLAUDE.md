# PyLand

IDE Python de bureau avec plateforme d'apprentissage intégrée, pour débutants francophones (ados, adultes, autodidactes ; plus tard enseignants et classes). L'élève apprend et crée de vrais programmes, avec interface graphique, dans un seul outil.

**Destination** : l'apprentissage le plus complet possible de Python, Tkinter et CustomTkinter ; un concepteur d'interface complet pour ces deux bibliothèques ; un IDE moderne et complet (mode Expert) pour l'élève qui se sent prêt à ne plus être un débutant.

**Référence du projet : [docs/cahier-des-charges.md](docs/cahier-des-charges.md).** À relire au début de chaque session importante et à mettre à jour quand une décision change. En cas de conflit entre ce fichier et le cahier des charges, le cahier des charges l'emporte.

## Principes pédagogiques (guident chaque décision)

1. Apprendre en faisant : chaque notion est suivie d'un exercice dans le vrai éditeur, jamais d'un simple quiz.
2. Une interface qui grandit avec l'élève : un outil n'apparaît qu'au moment où il est utile.
3. L'erreur est un moment d'apprentissage : messages traduits, expliqués, reliés à une leçon.
4. Voir ce que fait le code : exécution pas à pas, variables visibles.
5. Guider sans donner la réponse : indices progressifs, solution en dernier recours.
6. Aller vers l'autonomie : projets guidés entre exercices et création libre.
7. Motiver sans distraire : ludification légère.

En cas de doute sur une fonctionnalité, vérifier qu'elle respecte au moins un de ces principes.

## Architecture

Application de bureau en technologies web ; le code de l'élève est exécuté par le **Python installé sur l'ordinateur**, dans un **processus séparé** (c'est ce qui permet d'ouvrir de vraies fenêtres Tkinter / CustomTkinter).

| Composant | Choix |
| --- | --- |
| Enveloppe | Electron |
| Interface | React + TypeScript |
| Éditeur | Monaco |
| Autocomplétion | Pyright (Node.js) |
| Exécution | Python local, processus séparé |
| Correction des exercices | pytest (dans un environnement virtuel géré par PyLand) |
| Débogueur (v2) | debugpy |
| Progression | Base SQLite locale, hors ligne, sans compte |

Structure Electron attendue : processus principal (accès système, lancement de Python, fichiers) / preload (pont sécurisé) / renderer React. Le renderer n'a jamais d'accès direct à Node : tout passe par IPC via le preload (`contextIsolation` activé, `nodeIntegration` désactivé).

### Contenu pédagogique

Les leçons vivent dans des fichiers simples, **séparés du code de l'IDE** (dossier `lecons/`) : `chapitre.yaml` par chapitre, et par leçon `lecon.md`, `depart.py`, `tests.py`, `indices.md`, `solution.py`, `meta.yaml`. Les explications d'erreurs sont dans `erreurs.yaml`. Voir le cahier des charges pour le format exact.

Vérification d'un exercice : bouton Vérifier → `tests.py` lancé sur le code de l'élève dans un processus Python séparé, avec limite de temps → chaque test réussi coche un critère → tous cochés = leçon validée et progression enregistrée.

## Feuille de route

- **Version 1** : modes Apprendre/Créer, erreurs expliquées, leçons avec correction automatique, indices progressifs, bases de l'IDE (fichiers, coloration, autocomplétion, Exécuter, console avec `input()`), vérification de Python au démarrage.
- **Version 2** : exécution pas à pas, interface qui se dévoile, projets guidés, ludification légère.
- **Version 3** (plan validé, étapes 14 à 17 de ROADMAP.md) : leçons Tkinter, leçons CustomTkinter (livrée avec PyLand), puis concepteur d'interface pour les deux.
- **Version 4** (objectif validé, étapes 18 à 22) : mode Expert, troisième mode sans leçons : icônes, pip, plusieurs fichiers, terminal et autres outils d'un IDE complet.
- **Version 5** (aperçu, étapes 23 à 27) : cours approfondis (Python, Tkinter, CustomTkinter) et concepteur complet.
- Plus tard : tuteur IA optionnel, mode enseignant.

**Étapes de la version 1, dans l'ordre :**

1. Application Electron vide + éditeur Monaco
2. Détection de Python + guide d'installation ; bouton Exécuter, console, `input()`, bouton Arrêter
3. Ouverture et enregistrement de fichiers
4. Panneau de leçon qui lit le dossier des leçons
5. Bouton Vérifier et correction avec pytest
6. Explications d'erreurs en français
7. Indices progressifs et enregistrement de la progression
8. Rédaction des 16 premières leçons (d'autres leçons suivront : dictionnaires, SQLite, fichiers, etc. ; voir ROADMAP.md)

On ne commence pas une étape avant que la précédente fonctionne et soit testée.

Le détail des sous-étapes, leur état et les questions ouvertes sont suivis dans [ROADMAP.md](ROADMAP.md) : le mettre à jour à la fin de chaque sous-étape (case ✅, ligne « Dernière mise à jour »).

## Règles de travail

1. **Un module à la fois.** Une demande = une fonctionnalité précise. Ne pas anticiper les étapes suivantes ni ajouter de fonctionnalités non demandées.
2. **Plan d'abord.** Pour toute étape ou module non trivial, proposer un plan et attendre la validation de Patrick avant de coder.
3. **Tests en même temps que le code.** Écrire les tests de chaque module et les lancer avant de déclarer l'étape terminée. Dire clairement ce qui a été testé et ce qui ne l'a pas été.
4. **Git dès le premier jour.** Un commit après chaque étape qui fonctionne, message clair en français. Ne jamais committer ni pousser sans que Patrick l'ait demandé. Ne pas committer de secrets ni de `node_modules`.
5. **Robustesse face au code de l'élève.** Le code de l'élève tourne toujours dans un processus séparé, arrêtable, avec limite de temps pour les tests. Il ne doit jamais pouvoir bloquer l'IDE.
6. **Patrick est l'architecte et le testeur.** Expliquer simplement ce qui est produit et les choix faits ; il apprend à lire le TypeScript au fil du projet.
7. **Mettre à jour le cahier des charges** quand une décision change, et ce fichier quand une commande ou une convention change.

## Conventions

- Interface utilisateur, messages d'erreur, leçons, commentaires destinés à l'élève : **en français**.
- Code, noms de variables et de fichiers de l'IDE : en anglais, TypeScript en mode strict. (Le dossier de contenu `lecons/` garde son nom français.)
- Dépôt : https://github.com/patboudrum/PyLand.git (branche `main`).

## Thème de l'interface

- Thème sombre uniquement, couleurs dans `src/renderer/src/assets/main.css` (fond `#1e1e1e`, cartes `#252526`, accent `#0e639c`). Barres de défilement : `::-webkit-scrollbar` global, mêmes teintes que Monaco (`vs-dark`) pour que l'éditeur et le reste soient identiques.
- Boîtes de dialogue : toujours via `Modal` (classes `modal-*`), jamais celles du système.

## Monaco : points d'attention

- Chargé en local (jamais de CDN), via `src/renderer/src/monaco-setup.ts` ; seuls le cœur de l'éditeur, ses fonctionnalités et le langage Python sont importés (pas TypeScript/CSS/HTML/JSON, trop lourds).
- `src/renderer/src/monaco-features.ts` est dérivé de `node_modules/monaco-editor/esm/vs/editor/editor.main.js` (lignes `import './contrib|browser|standalone|common/...'`). À régénérer si la version de `monaco-editor` change.
- La CSP de `index.html` autorise `worker-src 'self' blob:` et `font-src 'self' data:` pour Monaco.

## Décisions prises

- Electron comme enveloppe ; Python = celui déjà installé chez l'élève (guide d'installation s'il manque).
- Projet gratuit et libre (open source), code sous licence LGPL 3.0 (fichiers `LICENSE` et `COPYING`) ; leçons (dossier `lecons/`) sous licence **Creative Commons BY-SA 4.0** (texte complet dans `lecons/LICENSE`, copié avec les leçons dans l'application installée ; choisie par Patrick le 19 décembre 2026).
- pytest installé par PyLand dans son propre environnement virtuel (étape 5A) ; autocomplétion Pyright en sous-étape 3D ; progression en SQLite (étape 7B, `node:sqlite`).
- Progression uniquement locale, sans compte en ligne.
- PySide6 abandonné (1er janvier 2027) : ni leçons ni concepteur ; seulement Tkinter et CustomTkinter. Qui veut PySide6 l'installe avec pip.
- Nom définitif : PyLand.
- Outillage de build : `electron-vite` (modèle React + TypeScript).
- Version minimale de Python acceptée : 3.13.
- Après chaque sous-étape, on s'arrête pour que Patrick teste avant de continuer.

## Environnement de développement

- Windows 11, shell PowerShell ou Git Bash. Node v24, Python 3.13, Git 2.55 installés.

## Commandes utiles

- `npm install` : installe les dépendances
- `npm run dev` : lance l'application en développement (rechargement à chaud, F12 pour les outils de développement)
- `npm run typecheck` : vérification des types (processus principal + interface)
- `npm run lint` : vérification du style de code
- `npm run build` : typecheck + compilation dans `out/`
- `npm run build:win` : installateur Windows
- `npm run fetch:wheels` : télécharge les fichiers d'installation de pytest et de debugpy dans `wheels/`, et prépare CustomTkinter dans `bibliotheques/` (internet requis ; lancé automatiquement par les commandes `build:*` ; `-- --force` pour retélécharger)

- `npm test` : tests unitaires (Vitest, fichiers `*.test.ts` à côté du code). À lancer depuis PowerShell : sous Git Bash, `vitest run <fichier>` échoue (« reading 'config' »)
- Simuler l'absence de Python (dev uniquement) : `PYLAND_SIMULATE_NO_PYTHON=1 npm run dev`

## Détection de Python

- `src/main/python/detector.ts` : essaie `py -3`, `python`, `python3` (Windows) ou `python3`, `python` (autres) ; version minimale 3.13 (`src/shared/python.ts`) ; vérifie aussi `import tkinter` (avertissement seulement).
- Résultat : `ok` / `trop-ancien` / `absent`, exposé à l'interface par IPC (`python:detect`) via `window.api.detectPython()`.

## Fichiers

- `src/main/files/fileService.ts` : ouvre et enregistre des `.py` (UTF-8, 1 Mo maximum), mémorise le fichier courant. Indépendant d'Electron (dialogues injectés), testé avec de vrais fichiers. `src/main/files/ipc.ts` : canaux `file:open`, `file:save`, dossier de départ des dialogues `Documents\PyLand`.
- Sécurité : le renderer ne passe jamais de chemin ; seul le processus principal sait quel fichier est ouvert. Canaux : `file:open`, `file:save`, `file:save-as`, `file:new`, `window:set-dirty`, `window:close-confirmed` (+ événement `window:close-requested`).
- **Aucune boîte de dialogue du système** : Ouvrir, Enregistrer sous et « Enregistrer les modifications ? » sont dessinées dans l'interface (thème sombre). Ne pas réintroduire `dialog.show*` d'Electron (boîtes blanches, non stylables).
- Ouvrir / Enregistrer sous : `src/shared/fileDialog.ts` (types, `checkFileName`, `nameWithPyExtension`, `moveSelection`, purs) ; `src/main/files/folderBrowser.ts` (parcourt les dossiers, **retient le dossier affiché** : l'interface envoie seulement « entrer dans le dossier `nom` du dossier affiché », « remonter », l'`id` d'un raccourci, puis un nom de fichier, jamais un chemin) ; `fileDialogHost.ts` (une boîte à la fois ; remplace les dialogues injectés de `fileService`, annulée si la fenêtre se recharge ou se ferme). Canaux : événement `file-dialog:open`, `file-dialog:view`, `file-dialog:navigate`, `file-dialog:confirm` (nom + `overwrite`), `file-dialog:cancel`. Seuls les dossiers et les `.py` sont listés (fichiers `.` cachés exclus, 2000 éléments au plus). Composants `FileDialog` (+ `FileDialogView` sans état, testé par rendu statique), `UnsavedDialog`, `Modal` (focus gardé dans la boîte, Échap, les touches ne sortent pas : F5/Ctrl+S inactifs tant qu'elle est ouverte).
- « Enregistrer les modifications ? » : `useDocument` expose `unsavedName` / `answerUnsaved` ; `ensureSaved()` attend la réponse de `UnsavedDialog` (rendu par `App`).
- Un seul document à la fois. Côté interface, le hook `useDocument` possède le contenu, le nom et le dernier contenu enregistré (« modifié » = différent ; logique pure dans `src/shared/document.ts`) et offre Nouveau / Ouvrir / Enregistrer / Enregistrer sous (Ctrl+N / O / S / Maj+S). Toute action qui ferait perdre des modifications passe par `ensureSaved()` (boîte « Enregistrer ? » de PyLand).
- Fermeture de la fenêtre : `src/main/files/closeGuard.ts` + `guardWindowClose()` interceptent `close` si le document est modifié et demandent à l'interface de trancher.
- Éditeur : `CodeEditor` reçoit `documentId` (propriété `path` de Monaco) ; chaque nouveau document ou fichier ouvert crée un nouveau texte, donc un historique Ctrl+Z vierge.

## Autocomplétion (Pyright)

- `src/main/language/pyrightService.ts` : lance le serveur de langage Pyright (`pyright/langserver.index.js`) avec `process.execPath` + `ELECTRON_RUN_AS_NODE=1` (pas besoin de Node chez l'élève), dialogue en JSON-RPC (`vscode-languageserver-protocol`). Indépendant d'Electron (commande et chemins injectés), testé avec le vrai Pyright et le vrai Python.
- Une requête = texte complet + position (`lang:complete`) ; le renderer ne donne jamais de chemin (`FileService.getDocumentPath()` : fichier courant, ou chemin fictif `__sans_titre__.py` jamais écrit). Le dossier du document est passé à Pyright en `extraPaths` (serveur relancé si le dossier change) ; son dossier de travail reste `Documents\PyLand` (Pyright le parcourt : ne jamais lui donner un gros dossier).
- Pyright ne demande que les sections `python` et `pyright` : les réglages d'analyse sont sous `python.analysis` **imbriqué** dans la réponse « python ». Pas de vérification de types, pas d'`import` automatiques, noms en `_` cachés (`src/shared/language.ts`).
- Côté éditeur : `src/renderer/src/python-language.ts` (fournisseurs Monaco : suggestions, détail, survol, aide à la signature) et `languageBridge.ts` (conversions pures). `wordBasedSuggestions` désactivé. Canaux : `lang:complete`, `lang:resolve` (détail d'une suggestion, par numéro dans la dernière liste), `lang:hover`, `lang:signature`.
- Dans le service, toute requête passe par `request()` (délai de 3 s, relance, synchronisation du texte) ; toute défaillance donne un résultat vide, jamais une erreur dans l'éditeur. Le paramètre actif d'une signature se lit dans la signature, pas dans l'ensemble.
- Le serveur démarre à l'avance (`warmUp`), s'arrête avec PyLand, se relance seul s'il tombe.
- Application empaquetée : `pyright` est dans `asarUnpack` (`electron-builder.yml`) ; `toUnpackedPath` (`serverPath.ts`) redirige `app.asar` vers `app.asar.unpacked`. Vérification : `npm run build:unpack`, puis lancer `dist/win-unpacked/PyLand.exe` (le dossier `dist` n'est pas versionné).

## Lecture des leçons

- `src/main/lessons/lessonReader.ts` (indépendant d'Electron, dossier injecté) lit `lecons/`, relu à chaque demande ; `lessonParsing.ts` : validation pure (YAML via le paquet `yaml`). Dossier : `lecons/` à la racine en dev, `process.resourcesPath/lecons` une fois installée (`src/main/lessons/ipc.ts`).
- Canaux : `lessons:list`, `lessons:get`. Le renderer ne donne qu'un identifiant (`03-boucles/02-boucle-for`), jamais un chemin ; il n'est jamais transformé en chemin. `solution.py`, `tests.py` et le texte des indices ne vont pas au renderer avant l'étape qui en a besoin.
- Formats : `chapitre.yaml` (`titre`, `description`) ; `indices.md` (sections `# Indice 1` à `# Indice 3`) ; `meta.yaml` comme dans le cahier des charges (`titre` et `criteres` obligatoires). Chaque `test:` d'un critère doit être une fonction de `tests.py`. Noms de dossiers : `01-nom` (minuscules sans accent).
- Dossier durable (leçons sur les fichiers) : `dossier: true` dans `meta.yaml`, fichiers fournis dans le sous-dossier `fichiers/` (noms sans accent, avec extension). `src/main/lessons/lessonFolders.ts` : `prepare(id)` crée `Documents/PyLand/Leçons/<id>` et copie les fichiers fournis **absents** (n'écrase jamais rien), `restore(id)` les remet d'origine (bouton Recommencer). Aucun fichier de l'élève n'est supprimé, même par Réinitialiser. Un fichier fourni peut être binaire (bases `.db` du chapitre 15) ; dans `tests.py`, toujours fermer les connexions SQLite ouvertes (sinon Windows garde le fichier bloqué). Canaux `lessons:open-folder`, `lessons:restore-files` ; le chemin ne quitte pas le processus principal. `runCode(code, lessonId)` : la leçon dont le dossier devient le dossier courant du programme (`workDir` de `startRun`), choisie par `lessonFolderToUse` (`src/shared/lessonFolder.ts`) : document de la leçon ou document sans fichier, en mode Apprendre ; un fichier ouvert à part garde son propre dossier. Interface : `useLessonFolder`, `LessonFolder`.
- Emballage : `extraResources` (`electron-builder.yml`) copie `lecons/` dans `resources/lecons`. Le test `repoLessons.test.ts` exige que tout le dossier `lecons/` du dépôt soit valide.
- `repoLessonsSolutions.test.ts` (vrai Python et vrai pytest, ignoré sans Python ou sans `wheels/`) contrôle chaque leçon du dépôt : `solution.py` réussit tous les critères, `depart.py` n'en réussit pas au moins un, et chaque `assert` de `tests.py` a un message pour l'élève. À relancer après toute écriture ou modification de leçon.
- Réponses d'élèves (bonnes et mauvaises) à partir du chapitre 11, et pour la leçon du pas à pas (`repoBouclesLessons.test.ts`) : un fichier par chapitre (`repoNombreSecretLessons.test.ts` et `repoCalculatriceLessons.test.ts` pour les projets du chapitre 8, `repoModulesLessons.test.ts`, `repoExceptionsLessons.test.ts`, `repoCarnetLessons.test.ts`, `repoFichiersLessons.test.ts`, `repoSqliteLessons.test.ts`, `repoClassesLessons.test.ts`, `repoProjetFinalLessons.test.ts`, `repoTkinterLessons.test.ts`, `repoCustomTkinterLessons.test.ts`, `repoConcepteurLessons.test.ts`, qui exige aussi que chaque `depart.py` et `solution.py` du chapitre 20 soit écrit exactement comme par le concepteur ; et `repoFonctionsLessons.test.ts` pour la leçon des parenthèses du chapitre 7), qui donne un tableau à `describeAnswers` (`lessonAnswers.testkit.ts`) : réponse acceptée (`null`), ou refusée avec un morceau du message attendu.
- Ne jamais renommer un dossier de leçon existant (la progression est enregistrée sous ce nom) : ajouter à la fin du chapitre, nouveaux chapitres à partir de 09 (plan : étape 9 de ROADMAP.md).
- Une leçon mal formée est écartée et signalée dans `problems`, sans gêner les autres.
- Interface : hook `useLessons` (liste, leçon en cours, ouverture) + `LessonPanel` (liste ou texte) + `LessonMarkdown` (`react-markdown` : HTML brut ignoré, liens non cliquables, images ignorées). Ouvrir une leçon = `useDocument().startFromText(depart.py)` (nouveau document sans fichier, « Enregistrer ? » si modifié). Le titre affiché vient de `meta.yaml` : `lecon.md` ne commence pas par un titre `#`.
- Carte du parcours (13A) : la liste des leçons est `LessonMap`, règles pures dans `src/shared/courseMap.ts` (`buildCourseMap` : comptes, leçon proposée par Continuer, chapitres repliés ; `describeStage` : étape d'un projet commencé). Rien n'est enregistré : tout vient de `useProgress()`. Les chapitres dépliés ou repliés par l'élève sont gardés par `LessonPanel`.
- Jours d'apprentissage (13B) : table `learning_days` (une ligne par jour, date **locale** `2026-12-31`), notés dans `progressService` par `markValidated` et `recordStagePassed`, même si la leçon ou l'étape était déjà réussie. L'instantané donne la liste (`learningDays`) ; série, total et phrase : `src/shared/learningDays.ts` (pur), calculés à l'affichage. Jamais de message négatif quand la série s'arrête.
- Badges (13C) : liste et conditions dans `src/shared/badges.ts` (pur ; ne jamais changer un `id`, il est enregistré ; les chapitres 1 à 7, 14 et 15 y sont visés par leur numéro). `awardBadges` (`src/main/progress/badgeKeeper.ts`) les attribue au lancement (sans annonce, avant la première réponse de `progress:get`) et après chaque vérification (`newBadges` dans la réponse de `lessons:verify`, affiché par `LessonVerify`). Une leçon illisible (problème `erreur`) empêche les badges « toutes les leçons ». Essais ratés : `failedChecks`, comptés par `verifyService` (`onFailed`) jusqu'à la réussite. Affichage : `BadgeList`.
- Modes : `src/shared/mode.ts` + `ModeSwitch` (état dans `App`, Apprendre au démarrage). En Créer, `LessonPanel` est masqué (`visible={false}`) mais reste monté pour garder sa vue ; le document n'est jamais touché par un changement de mode.

## Environnement de pytest

- `src/main/python/pytestEnv.ts` (indépendant d'Electron, commande injectable, testé avec un vrai Python) : `createPytestEnv({ venvDir, wheelsDir }).ensure(python)` crée au premier besoin un environnement virtuel dans `userData/pytest-env` et y installe pytest **sans internet** (`pip install --no-index --find-links wheels`). Résultat : le Python de l'environnement (`venvPythonPath`) à utiliser pour lancer pytest, ou un échec avec message français.
- Marqueur `pyland-env.json` (Python de base + liste des wheels) : si l'un change, l'environnement est recréé ; sinon réutilisé après un `import pytest`. Des appels simultanés partagent un seul travail ; un échec n'est jamais mémorisé.
- `wheels/` (non versionné) : `npm run fetch:wheels` (version de pytest fixée dans `scripts/fetch-wheels.mjs`). En dev : `wheels/` à la racine ; installée : `resources/wheels` (`extraResources`).
- Canal `pytest:ensure` / `window.api.ensurePytestEnv()` (le chemin du Python de l'environnement ne quitte pas le processus principal) ; `PythonIpc.ensurePytestEnv()` pour les autres modules du processus principal. Types et messages d'échec : `src/shared/pytestEnv.ts`.

## Bibliothèques livrées (CustomTkinter)

- `bibliotheques/` (non versionné, versions fixées dans `scripts/fetch-wheels.mjs`, copié dans `resources/bibliotheques`) : CustomTkinter, darkdetect et packaging, déjà décompressés. Rien n'est installé chez l'élève. Garder les dossiers `.dist-info` : ils contiennent les licences.
- `src/main/python/libraries.ts` (`librariesEnv`) donne ce dossier au programme par `PYTHONPATH`, avant celui de l'élève : **la version de PyLand l'emporte sur la sienne**. Utilisé par `startRun` (Exécuter et pas à pas, option `librariesDir`). Vérifier : variable `PYLAND_LIBRARIES_DIR`, lue par `pyland_plugin.py` pour le seul programme de l'élève (pytest n'y a pas accès). Autocomplétion : `extraPaths`, après le dossier du document. Le chemin vient de `PythonIpc.librariesDir`.
- Dossier absent : seul `import customtkinter` échoue. Tests : `libraries.test.ts` (toutes les versions installées, `pythonsWithTkinter` dans `pythons.testkit.ts`).

## Exécution pas à pas (debugpy)

- debugpy est installé avec pytest dans l'environnement de PyLand (version fixée dans `scripts/fetch-wheels.mjs`, variante `py2.py3-none-any` obligatoire) ; `PytestEnvOutcome.libraryDir` = dossier qui le contient. Le programme tourne avec le Python de l'élève, **pas** celui de l'environnement.
- `src/main/python/stepper/stepper.ts` (indépendant d'Electron) : `startStepping` = `startRun` + `onPause` (`StepPause`, `src/shared/stepper.ts`), `step()`, `resume()`. L'adaptateur de debugpy est un processus à part, piloté en DAP par ses entrées et sorties (`dapClient.ts`) ; le programme s'y connecte (port libre choisi par le système).
- `pyland_step.py` (importé avec `?raw`) exécute le programme comme `python programme.py`. Ne pas le remplacer par `python -m debugpy` : `stopOnEntry` y est ignoré et chaque erreur affiche une trentaine de lignes internes.
- Les `rules` de `attach` limitent le suivi au programme et au lanceur. Ne pas compter sur `stepOut` pour ressortir d'un autre fichier : au retour d'un `import`, debugpy perd la pause.
- Canaux : `python:run-steps` (mêmes règles que `python:run` : un seul programme à la fois), `python:step`, `python:step-over`, `python:resume`, `python:set-breakpoints`, événement `python:pause`. `python:stop` agit aussi pendant la préparation de debugpy (résultat `annule`), qui se termine alors en arrière-plan.
- Interface : `useRun` (`state.step` : phase `preparation` / `pause` / `ligne` / `continue`, + dernière pause), règles pures dans `src/shared/stepDisplay.ts`, boutons dans `RunControls` (en-tête) et `StepBar` (barre au-dessus du code), message dans l'en-tête de la console, `CodeEditor` (`stepLine`, `readOnly`). Raccourci **F10** (Pas à pas, puis Ligne suivante) ; F5 arrête. Pendant le pas à pas, le code et Recommencer sont bloqués pour le document lancé.
- Panneau Variables : `VariablesPanel` (à droite du code, monté seulement pendant le pas à pas), règles pures dans `src/shared/stepVariables.ts` (sections, valeurs changées depuis `state.step.previous`, types en français, `<objet Chat>` au lieu de l'adresse mémoire). Le contenu (`attributes`, un seul niveau) n'est lu que pour les objets des classes écrites dans le programme (`<__main__.…>`), pas pour ceux des bibliothèques.
- Points d'arrêt : des repères de Monaco dans `CodeEditor` (marge à gauche des numéros), qui suivent le texte ; lus au lancement (`getBreakpoints()`), envoyés à chaque changement pendant le pas à pas, effacés avec un nouveau document ou Recommencer (`clearBreakpoints()`), jamais enregistrés. Exécuter les ignore ; seul « Continuer » (et le pas à pas) s'y arrête.

## Projets guidés (étapes)

- Format : dans `meta.yaml`, `etapes` (au moins 2, chacune `titre` + `criteres`) remplace `criteres` ; `lecon.md` présente le projet ; chaque étape a son dossier `etape-N/` avec `consigne.md`, `indices.md`, `solution.py` (rien de tout cela à la racine). Un seul `depart.py` et un seul `tests.py`. Projets livrés : `08-projet/01-nombre-secret`, `08-projet/02-calculatrice`, `13-projet-carnet/01-carnet-adresses`, `17-projet-final/01-carnet-sqlite`, `20-concepteur/02-carnet-fenetre` ; exemple minimal pour les tests : `src/main/lessons/fixtures/lecons`.
- Tous les tests tournent à chaque vérification : ceux d'une étape doivent rester vrais sur le programme terminé (donner dès l'étape 1 toutes les réponses à `input()`, dans le même ordre). `repoLessonsSolutions.test.ts` exige que la solution de l'étape N réussisse les étapes 1 à N, et pas la suivante.
- `src/shared/stages.ts` (pur) : étapes réussies, étape en cours, affichage (`viewStages`), messages. `verifyService` appelle `onStagePassed` et renvoie `stagePassed` quand une étape est réussie pour la première fois. Base : table `lesson_stages` ; dans l'instantané, `stagesPassed` et `stageHelp`. Un projet déjà `validated` a toutes ses étapes réussies.
- Interface : `LessonStages` ; `useHelp(lessonId, stage, ...)` et les canaux d'indice et de solution prennent l'étape (null pour une leçon ordinaire).
- Essayer un autre dossier de leçons (dev uniquement) : `PYLAND_LESSONS_DIR=<dossier>`.

## Concepteur d'interface (16A, 16B)

- `src/shared/designer/` (TypeScript pur). `design.ts` : description d'une fenêtre ; `program.ts` : `newProgram(design)`, `readDesign(code)`, `updateProgram(code, design)`, les seules fonctions à utiliser depuis l'interface. Rien n'est enregistré à part : le `.py` suffit pour rouvrir le dessin.
- Zone entre `ZONE_START` et `ZONE_END` : ne jamais changer ces deux textes (ils sont dans les fichiers des élèves). Tout ce qui est en dehors reste identique au caractère près ; `updateProgram` refuse si la zone n'est pas comprise, si le dessin a un problème (`checkDesign`) ou s'il change de bibliothèque.
- Relecture (`pythonSyntax.ts`, `readZone.ts`) sans exécuter le code : tout ce que le dessin ne pourrait pas garder est refusé (`ZoneError`, avec la ligne), jamais ignoré, car la zone est ensuite réécrite.
- Ajouter un élément ou un réglage : `catalog.ts` (et `ElementKind` / `SettingId`) ; l'écriture, la relecture et les contrôles suivent. Un nouveau **type** de réglage se traite aussi dans `writeZone.ts`, `readZone.ts` et `checkDesign.ts`.
- Tests : `randomDesign` (`designer.testkit.ts`) pour l'aller-retour ; `src/main/python/designerWindows.test.ts` ouvre les vraies fenêtres et exige que tous les éléments du catalogue soient essayés.
- Gestes : `editDesign.ts` (pur ; ajouter, déplacer, supprimer, insérer ou retirer une ligne ; `null` = geste refusé). Interface : hook `useDesigner` (relit le dessin depuis le code à chaque rendu, ne garde que la vue, la sélection et les messages), `useGridDrag` (glisser-déposer), composants dans `components/designer/`, styles dans `assets/designer.css`. **Ne jamais garder une copie du dessin dans un état** : le code est la seule source.
- Le dessin modifie le texte par `CodeEditor.replaceText()` (plus petite différence, `src/shared/textChange.ts`), pas par `setCode` : sinon les points d'arrêt sont perdus. Monaco reste monté, caché, pendant le dessin.
- Cadres (16D2) : une grille se désigne par son `Container` (`null` : la fenêtre, sinon le nom du cadre) dans les gestes, les cases (`GridCell`) et la sélection d'une ligne ou d'une colonne. `moveElement` avec un `Container` change de grille (`null` si un cadre irait dans lui-même). `DesignCanvas.drawGrid` dessine toutes les grilles ; `cellAt` vise la case la plus à l'intérieur, sauf celles du cadre qu'on tient. Supprimer un cadre non vide passe par `PendingChange.content`. Ne pas arrêter la propagation des touches dans le dessin : les raccourcis de PyLand écoutent sur `window`.
- Propriétés (16B2) : `PropertiesPanel` (élément, ligne ou colonne, ou fenêtre selon la sélection) parcourt les réglages de `catalog.ts` ; champs dans `PropertyFields`, lecture de ce que l'élève tape dans `fieldValues.ts`, couleurs dans `colors.ts` (purs). Chaque champ donne un `DesignChange` à `designer.change` (écrit) ou `designer.problem` (pourquoi ce serait refusé). Texte, titre et choix d'un menu suivent la frappe (`continuing` : un seul Ctrl+Z pour tout) ; les autres champs attendent Entrée ou la sortie du champ. Le panneau enregistre le champ ouvert avant un clic ailleurs, F5 ou Ctrl+S.
- Un geste qui fait disparaître un nom encore utilisé par le code (`lostNames`) passe par `LostNamesDialog`.
- En pilotant l'application : ne pas lancer les tests en même temps, leurs fenêtres Tkinter prennent le focus.
- Fonctions (16C2) : `studentFunctions.ts` (pur ; fonctions utilisables = `def` sans décalage au-dessus de la zone, avertissements, écriture d'une nouvelle fonction), champ `CommandField`. `commandProblem` avertit, il ne bloque jamais le dessin. `designer.createFunction` modifie le code en deux `replaceCode` (le second `continuing`) : points d'arrêt gardés, un seul Ctrl+Z.
- Historique (16D1) : celui de Monaco, le seul (`CodeEditor.history`, `onHistoryChange`). Dans le dessin, `useHistoryKeys` capte Ctrl+Z / Ctrl+Y, sauf dans l'éditeur et les champs hors `.prop-field`, qui ont le leur ; dans un champ de propriété, une frappe pas encore écrite dans le programme s'efface d'abord (`TextField`). À l'ouverture d'un document, `useDesigner` choisit l'affichage : « Les deux » s'il contient une zone, sinon le code.
- Affichages (16C1) : `code`, `dessin`, `deux` (`DesignerView`). En « Les deux », la place de l'éditeur ne dépend pas du dessin (`.app-work-both`, `designer.css`) : il ne doit pas bouger quand la zone devient un instant illisible pendant la frappe. Lignes allumées : `linesOfPart(code, selection)` (`partLines.ts`, à partir de la zone relue, donc juste aussi après une retouche à la main), données à `CodeEditor` par `designLines` ; la vue ne défile jamais quand l'élève écrit dans le code.
- Visible en mode Créer, et en mode Apprendre une fois débloqué (outil `concepteur`, chapitre 20) si le programme contient une zone ; « Nouvelle fenêtre » en mode Créer seulement. La disposition de « Les deux » dépend de la largeur de `.app-work-both` (`@container`), pas de celle de PyLand. Le pas à pas ramène au code. À vérifier en pilotant l'application (pas de test DOM).

## Outils débloqués par les leçons

- `src/shared/tools.ts` (pur) : `TOOLS` (noms acceptés dans `debloque` de `meta.yaml`, un autre nom rend la leçon invalide), `isToolUnlocked` (leçon de l'outil ouverte, ou leçon placée après elle réussie ; débloqué si aucune leçon ne le présente), `isToolVisible` (toujours visible en mode Créer). Rien n'est enregistré pour un outil : tout se déduit de `ProgressSnapshot.lessons`, où une leçon ouverte a toujours une entrée.
- `useLessons(startDocument, onOpened)` : `App` y relit la progression après chaque ouverture. `useToolUnlock` : annonce au passage verrouillé → débloqué, jamais au lancement.
- Pas à pas verrouillé : bouton absent, F10 sans effet, marge des points d'arrêt masquée (`showBreakpointMargin`). Nouvel outil : l'ajouter à `TOOLS`, à `debloque` d'une leçon et au test de `repoLessons.test.ts`.

## Vérification des leçons (Vérifier)

- `src/main/lessons/verifier.ts` (indépendant d'Electron) : `startVerification` lance `python -m pytest -p pyland_plugin tests.py` avec le Python de l'environnement de pytest, dans un dossier temporaire supprimé à la fin ; limite globale de 30 s (arbre de processus arrêté), annulable. `verifyService.ts` enchaîne lecture des tests → environnement → vérification, une seule à la fois. Canaux `lessons:verify` / `lessons:verify-cancel`. Types : `src/shared/verify.ts`. `verifyResults.ts` (pures) convertit le résultat brut de pytest en résultat **par critère** (`reussi` / `echoue` + message / `non-execute`, ordre de `meta.yaml`) ; seul ce résultat quitte le processus principal. Statut `reussie` = tous les critères réussis (jamais après un délai ou une annulation). `cleanFailureMessage` ne garde que les messages écrits pour l'élève (détail technique de pytest et exceptions du test supprimés).
- Plugin `src/main/lessons/plugin/pyland_plugin.py` (importé avec `?raw`, type dans `src/main/raw.d.ts`). Fixtures pour `tests.py` : `code` (texte du code de l'élève), `run(entrees=None, delai=None, ajout=None, avant=None, fichiers=None)` (exécute le programme de l'élève dans un sous-processus à part, 5 s par défaut ; renvoie sa sortie avec `.erreurs`, `.code_retour`, `.ok` ; `entrees` alimente `input()` ; `ajout` = lignes Python ajoutées à la fin d'une **copie** du programme dans le même dossier temporaire, pour essayer une fonction de l'élève, par exemple `run(ajout="print(carre(5))")` ; l'élève ne voit jamais l'ajout, le fichier de l'élève n'est pas modifié ; `avant` = lignes exécutées avant le programme, avec leurs propres variables, pour fixer le hasard en remplaçant `random.randint` : un `import` oublié par l'élève reste une erreur ; exemples dans les `tests.py` du chapitre 11 ; celui du chapitre 13 remplace `input` pour savoir ce qui s'affiche après chaque réponse ; chaque exécution a un dossier courant neuf avec les fichiers de la leçon, `fichiers={"nom.txt": "texte"}` en ajoute ou en remplace (des octets `bytes` sont écrits tels quels : c'est ainsi que le projet final relance le programme avec sa base SQLite), `None` en retire ; `sortie.fichiers` donne ceux qui existent à la fin, `sortie.dossier` leur dossier), `output` (= `run()`). Une exécution identique n'est faite qu'une fois. Les résultats sont écrits au fur et à mesure dans `results.jsonl` (`parseResults`), jamais lus dans l'affichage de pytest.
- Fenêtres (14A) : fixture `fenetre(actions=None, delai=None, avant=None, fichiers=None)` du même plugin, pour Tkinter et CustomTkinter : `f = fenetre([ecrire("Léa", champ=1), cliquer("Dire bonjour")])` (`from pyland_plugin import cliquer, ecrire`), puis `f.montre("bonjour lea")`, `f.textes`, `f.trouver("champ")` (sortes : bouton, etiquette, champ, zone, case, option, liste, curseur, cadre, autre), `.ligne` / `.colonne` / `.grille`, `f.titre`, `f.taille`, `f.messages` (boîtes de message, réponse « oui » ou « OK »), `f.fermee`, `f.sortie`. Aussi (15B) : actions `choisir("Grande", liste=1)` et `deplacer(70, curseur=1)` ; `f.classe` (Tk ou CTk), `f.mode` (light, dark, ou system si le programme n'a rien choisi), `f.colonnes_etirees` / `f.lignes_etirees` ({numéro: weight}, aussi sur un cadre) ; pour un élément, `.fond` et `.couleur` (`#rrggbb`, `transparent`, ou la liste [clair, sombre]), `.police` (famille, taille, gras), `.arrondi`, `.choix`, `.bornes`, `.parent` (None : la fenêtre). CustomTkinter multiplie `padx` et `pady` par l'agrandissement de l'écran : ne pas juger leur valeur exacte. Le programme tourne dans `plugin/pyland_fenetre.py`, qui remplace `mainloop()` (actions, relevé, fermeture) et garde les fenêtres invisibles. Oublis courants (pas de fenêtre, pas de `mainloop()`, élément absent ou non placé, erreur pendant un clic) : message automatique pour l'élève. Sans Tkinter, la vérification donne `erreur` (pas un essai raté). Tests : `windowDriver.test.ts`. `command=f()` (fonction lancée tout de suite, bouton sans effet) ne provoque pas d'erreur : chaque `tests.py` avec un bouton le signale lui-même (`verifier_commandes`, chapitre 18). Tableaux Markdown non affichés dans les leçons : utiliser une liste.
- Dans `tests.py`, ne pas juger la ponctuation, les accents ni les majuscules d'un message quand ce n'est pas l'objet de la leçon (`from pyland_plugin import simplifie`, à appliquer aux deux textes comparés). Un texte imposé refusé pour une ou deux lettres doit montrer l'écart : `presque(f.textes, attendu)` (même import) donne le message « Tu y es presque... », ou un texte vide.
- Dans `tests.py`, mettre un message pour l'élève dans les `assert` (`assert x == 2, "Il faut afficher 2."`). `LessonReader.getVerification(id)` donne `tests.py` et les critères : réservé au processus principal.

### Interface de Vérifier

- Hook `useVerification(lessonId)` (état par leçon : changer de leçon efface le résultat et annule une vérification en cours ; réponses tardives écartées), `LessonCriteria` (liste ☐ / ✔ / ✘ + message), `LessonVerify` (bas du panneau : bouton Vérifier / Annuler + bandeau). Règles pures et testées dans `src/shared/verifyDisplay.ts`. Raccourci **F6** (Ctrl+Entrée est pris par Monaco), actif seulement en mode Apprendre avec une leçon ouverte et Python disponible. Le code vérifié est celui de l'éditeur (enregistré ou non).
- Progression : voir « Progression (SQLite) ». `useVerification(lessonId, onVerified)` appelle `onVerified` après chaque vérification terminée (réussie ou non : une étape déjà réussie compte pour le jour d'apprentissage) ; `App` relit alors la progression (`useProgress().reload`). Une leçon réussie le reste. Coche : `ValidatedMark` (liste et vue de la leçon).
- Le hook n'est pas couvert par des tests automatiques (pas d'environnement DOM dans le dépôt) : en cas de changement, le vérifier en pilotant l'application (port de débogage `--remote-debugging-port`). Dans Monaco (EditContext), il faut cliquer dans l'éditeur (`Input.dispatchMouseEvent`) avant `Input.insertText`, et le focus doit y être pour Ctrl+Z. Attention : Monaco **referme tout seul** les parenthèses, crochets et guillemets pendant la saisie : le code exécuté n'est pas forcément celui qu'on a envoyé (préférer des exemples sans parenthèse, comme `x = = 1`, et vérifier le texte de l'éditeur).

## Indices et solution

- `LessonReader.getHint(id, n)` / `getSolution(id)` (canaux `lessons:hint` / `lessons:solution`, `window.api.getHint / getSolution`) : le texte d'un indice et `solution.py` ne partent que sur demande, un indice à la fois ; jamais avec `lessons:get` ni `lessons:list`.
- Règle (`src/shared/helpDisplay.ts`, pure) : indices dans l'ordre ; solution seulement après les 3 indices, puis confirmation en ligne. Hook `useHelp(lessonId, stage, hintCount, saved)` (état par leçon ; à la première ouverture d'une leçon dans la session, il redemande les indices déjà ouverts et la solution vue, d'après la progression enregistrée), composant `LessonHelp` (+ `LessonHelpView` sans état, testé par rendu statique). La solution s'affiche en lecture seule, elle ne remplace jamais le code de l'éditeur.

## Progression (SQLite)

- `src/main/progress/progressService.ts` (indépendant d'Electron, chemin injecté, testé avec de vrais fichiers) : `node:sqlite` (intégré à Node, rien à compiler), fichier `progression.db` dans `userData` (`src/main/progress/ipc.ts`). Schéma versionné par `PRAGMA user_version` ; **pour faire évoluer le schéma, ajouter une migration à la fin de `MIGRATIONS`, jamais modifier une migration existante**.
- La lecture se fait toujours dans une copie en mémoire ; la base est écrite au passage. Une panne (fichier abîmé → renommé `.abime-<date>` et base neuve ; version plus récente ; dossier inaccessible ; écriture impossible) donne un avertissement (`ProgressSnapshot.warning`, bandeau dans `App`) et jamais une erreur : la progression ne doit pas gêner l'IDE.
- Le renderer peut lire (`progress:get`), signaler la leçon ouverte (`progress:lesson-opened`), mémoriser le mode (`progress:set-mode`) et gérer le brouillon du code d'une leçon (`progress:get-draft` / `save-draft` / `clear-draft`). Réussite : notée par `verifyService` (`onValidated`) ; indices et solution vue : notés par `lessons:hint` / `lessons:solution`. Types : `src/shared/progress.ts`. Hook `useProgress` (lecture, `reload`). Schéma actuel : version 5 (`lesson_progress`, `app_state`, `lesson_drafts`, `lesson_stages`, `learning_days`, `badges`).
- Reprise (7C, règles pures dans `src/shared/resume.ts`) : au lancement, `App` rouvre une seule fois la dernière leçon (mode Apprendre, rien commencé) ; mode mémorisé (`app_state.mode`) ; `App` n'affiche rien tant que la progression n'est pas lue. Brouillon : `useLessonDraft` enregistre le code du document de la leçon (`useLessons().lessonDocumentId` = `documentId` renvoyé par `startFromText`), 600 ms après la frappe, supprimé si le code revient au départ ; restauré par `useLessons.open`. Bouton Recommencer : `LessonRestart`, remplacement dans le même document après `CodeEditor.markUndoPoint()` (Ctrl+Z ramène tout).
- Réinitialiser (bas de la liste des leçons, `ResetDialog`) : `progressService.resetAll()` (tout ou rien, le mode est gardé), canal `progress:reset`. Dans `App`, annuler la vérification et abandonner le brouillon en attente (`useLessonDraft` renvoie `discard`) **avant** l'effacement, puis refermer la leçon (`lessons.close`), `help.reset`, relire la progression ; l'éditeur n'est vidé (`discardDocument`) que s'il contient une leçon sans fichier. Tout nouvel état gardé en mémoire par leçon doit être remis à zéro ici.
- Pour tester l'application sans toucher à sa vraie progression : lancer avec `--user-data-dir=<dossier jetable>`, et `PYLAND_DOCUMENTS_DIR=<dossier jetable>` (dev uniquement) pour ne pas toucher non plus à `Documents\PyLand`. Pour repartir de zéro : fermer PyLand et supprimer `%APPDATA%\pyland\progression.db`.

## Explications d'erreurs

- `src/shared/pythonError.ts` (pur) : `parsePythonError(stderr)` lit la **dernière** erreur d'un texte stderr (`{ type, message, suggestion?, frames[] }`, `null` s'il n'y en a pas) ; `findStudentLine(erreur, estFichierDeLEleve)` donne la ligne fautive dans le fichier de l'élève. Testé avec de vraies erreurs de Python (`src/main/python/pythonErrorCorpus.test.ts`).
- `lecons/erreurs.yaml` (mode d'emploi en commentaires dans le fichier) : explications par type d'erreur, avec des `cas` à `motif` (expression régulière sur le message anglais de Python) et des `{nom}` captés par `(?<nom>...)`. Validation pure : `src/main/lessons/errorGuideParsing.ts` ; choix de l'explication (cas > type > parent connu > texte général) : `errorExplainer.ts`. Lu par `LessonReader.getErrorGuide()`, relu à chaque demande ; ses problèmes s'ajoutent à ceux des leçons.
- Canal `errors:explain` / `window.api.explainError(stderr)` ; types dans `src/shared/errorExplain.ts`. Le test `repoErrorGuide.test.ts` vérifie chaque motif du vrai fichier contre le vrai Python : à relancer après toute modification de `erreurs.yaml`.
- Affichage (6C) : `src/main/python/errorPaths.ts` réécrit les chemins des lignes `File "..."` de stderr (nom du fichier, ou « ton programme ») avant l'envoi à l'interface ; `python:exit` porte `programName`. `src/shared/runError.ts` (pur) assemble l'erreur affichée (`buildRunError`) et décide du surlignage (`errorLineToShow` : même document, même code). Hook `useRun` (état `error`, explication demandée à la fin du programme, écartée si Effacer ou nouveau lancement entre-temps), `ErrorHelp` (bloc sous le message de Python, textes via `LessonMarkdown`), `CodeEditor` (`errorLine`, `goToLine` par `ref`). Le hook et l'éditeur se vérifient en pilotant l'application (pas de test DOM).
- Erreur dans une fonction appelée par une fenêtre (14A) : Tkinter l'affiche et le programme continue, code de sortie 0. `lastWindowError` (`src/shared/runError.ts`) la trouve dans stderr ; `useRun` l'explique aussitôt (`RunError.inWindow`), et l'explication reste après la fermeture ou Arrêter. Pas à pas : `stepMessage(step, code)` dit d'utiliser la fenêtre quand le programme attend dans `mainloop()`.
- Leçon à revoir (6D) : `chooseLesson` (`errorExplainer.ts`) prend d'abord le `lecons_liees_erreurs` de la leçon ouverte (type d'erreur ou type parent), puis le `lecon` de `erreurs.yaml` ; jamais la leçon ouverte ni une leçon inconnue. `LessonReader.getErrorLessons(id)` fournit liens et titres ; l'identifiant de la leçon ouverte voyage avec `explainError(stderr, lessonId)` (null en mode Créer). `App.reviewLesson` ouvre la leçon et passe en Apprendre ; `useLessons` possède `listOpen`.
- Les messages de Python changent d'une version à l'autre : `repoErrorGuide.test.ts` lance ses exemples avec toutes les versions installées (3.13, 3.14...) et exige que chaque cas de `erreurs.yaml` soit confirmé par un vrai message. Pour ajouter une explication : écrire le cas, ajouter un exemple au tableau `EXAMPLES`, `npm test`.
- Liens vers les leçons (8C) : `erreurs.yaml` donne la leçon de rappel par défaut (`lecon:` d'un type ou d'un cas : NameError → variables, IndentationError → « Si… sinon », ZeroDivisionError → calculs, EOFError → demander un texte, ValueError (`int` → demander un nombre, `float` → nombres à virgule, `remove` → modifier une liste), UnboundLocalError → variables d'une fonction, AttributeError et affectation d'une case (texte) → transformer un texte, position trop grande dans un texte → découper un texte, IndexError → listes, arguments d'une fonction → fonctions, etc.). **Piège** : le `lecons_liees_erreurs` d'une leçon passe avant `erreurs.yaml`, et un lien `SyntaxError` couvre aussi `IndentationError` (son parent) : toute leçon à partir de « Si… sinon » déclare donc aussi `IndentationError`. KeyError et clé impossible → créer un dictionnaire, nombre de valeurs à répartir → parcourir un dictionnaire. ImportError, ModuleNotFoundError, nom absent d'un module, `import` oublié, `choice` et `randint` mal utilisés → importer un module ; calcul impossible et date impossible → `math` et `datetime`. Les leçons du chapitre 11 ne déclarent pas `NameError` : leur lien passerait avant celui de l'`import` oublié. `try` sans `except` → prévoir une erreur (les leçons du chapitre 12 ne déclarent pas `SyntaxError`, pour la même raison). Erreurs de fichiers (OSError, FileNotFoundError, PermissionError, UnicodeDecodeError, fichier refermé) → lire un fichier ; mauvais mode (`UnsupportedOperation`) et `write` d'un nombre → écrire dans un fichier ; `JSONDecodeError` et mauvais usage de `json` → garder un dictionnaire. Erreurs de `sqlite3` (`OperationalError`, `ProgrammingError`, `DatabaseError`) → créer une table, sauf colonne inconnue → chercher dans une base. Classes (8 cas, reconnus au nom en majuscule ou à `Classe.methode()` dans le message) : création d'un objet, attribut inconnu, crochets → créer une classe ; `self` oublié ou objet absent → les méthodes ; les leçons du chapitre 16 ne déclarent donc que `IndentationError`. Parenthèses oubliées (`'function'` ou `'method'` dans le message) ou en trop (`'NoneType' object is not callable`) → avec ou sans parenthèses (`07-fonctions/04`). Fenêtres (chapitre 18) : `TclError` et cas de Tkinter dans `AttributeError` et `TypeError`, placés **avant** les cas des classes (sinon `tk.Label` passe pour une classe de l'élève) ; les leçons du chapitre 18 ne déclarent donc que `IndentationError`, et leurs exemples vont dans `WINDOW_EXAMPLES` de `repoErrorGuide.test.ts` (ignorés sans Tkinter ou sans écran). CustomTkinter (chapitre 19) : même règle, exemples dans `CTK_EXAMPLES` ; un réglage inconnu y est une `ValueError` (`are not supported arguments`), pas une `TclError` ; anciens noms et `config` → moderniser, couleurs et polices → couleurs et polices. Pas de lien (et noté) pour RecursionError : aucune leçon prévue. Un lien cassé est signalé par `reader.list().problems`, donc par `repoErrorGuide.test.ts`.
- En YAML : mettre entre guillemets un texte qui commence par `` ` `` ou `'`, et écrire les pistes en liste à tirets (pas `[...]`).

## Exécution du code de l'élève

- `src/main/python/runner.ts` : lance `python -u` sur l'exécutable détecté (pas le lanceur `py`) et renvoie la sortie en direct. Deux modes : `{ code, baseDir }` (code écrit dans un dossier temporaire, supprimé à la fin) ou `{ filePath }` (fichier de l'élève lancé à sa place, dossier courant = son dossier, jamais modifié ni supprimé). `PYTHONDONTWRITEBYTECODE=1` évite les `__pycache__`.
- `src/main/python/runTarget.ts` : si le document a un fichier, Exécuter l'enregistre d'abord (enregistrement automatique) puis lance ce fichier ; sinon fichier temporaire. En cas d'échec d'enregistrement, rien n'est lancé. Le résultat de `python:run` porte `file: { name }` quand un fichier a été enregistré (l'interface retire alors le « modifié »). Indépendant d'Electron, testé avec un vrai Python.
- `src/main/python/ipc.ts` : canaux `python:detect`, `python:run` (invoke) et `python:output`, `python:exit` (événements). Un seul programme à la fois.
- Arrêt : `window.api.stopCode()` (canal `python:stop`) → `RunHandle.kill()`, qui arrête tout l'arbre de processus (`taskkill /PID <pid> /T /F` sous Windows ; `detached` + `process.kill(-pid)` ailleurs). L'événement `python:exit` porte `stopped: true` dans ce cas.
- Saisie : le programme garde son entrée ouverte ; `window.api.sendInput(texte)` (canal `python:input`) → `RunHandle.write()`. L'interface répète (écho) la réponse dans la console (flux `stdin`), car le programme ne la renvoie pas.
- Côté interface : `window.api.runCode / stopCode / sendInput / onRunOutput / onRunExit`, hook `useRun` (`run`, `stop`, `sendInput`, `clear`), composant `Console` (avec son champ de saisie). Le bouton Exécuter devient Arrêter pendant l'exécution ; F5 fait les deux.
- `src/shared/` : code partagé main/renderer, sans dépendance Node ni DOM (types, guide d'installation).
- Le détecteur reçoit un « runner » injectable : c'est ce qui permet de le tester sans Python réel.
- Sortie : le runner ramène `\r\n` à `\n` (`src/shared/newlines.ts`, un normaliseur par flux). `src/main/python/outputBatcher.ts` regroupe la sortie (30 ms) avant l'IPC ; côté interface, `src/shared/output.ts` fusionne les morceaux et limite la console à 200 000 caractères.
- Les fenêtres Tkinter s'ouvrent normalement malgré `windowsHide: true` (vérifié) ; les tests Tkinter sont ignorés sans écran (Linux sans `DISPLAY`) ou sans Tkinter.
