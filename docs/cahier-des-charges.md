# Cahier des charges – PyLand

Dec 18, 2026 · @Patrick

## Vision et public cible

PyLand est un environnement de développement (IDE) Python pour ordinateur qui intègre une plateforme d’apprentissage. L’élève apprend et crée de vrais programmes, avec interface graphique, dans le même outil.

L’apprentissage n’est pas un module à part : c’est une couche posée sur l’IDE, très présente au début et de plus en plus discrète à mesure que l’élève progresse.

**Destination du projet** (précisée le 1er janvier 2027) : réunir dans un seul outil

1. l’apprentissage le plus complet possible de Python, de Tkinter et de CustomTkinter ;
2. un concepteur d’interface complet pour Tkinter et CustomTkinter ;
3. un IDE moderne et complet, le mode Expert, que l’utilisateur active quand il se sent prêt et qui lui montre qu’il n’est plus un débutant.

**Public cible**

- Débutants complets en programmation, adolescents et adultes, francophones en priorité
- Autodidactes qui veulent passer des exercices à de vrais projets
- Plus tard : enseignants et classes (mode enseignant)

**Ce qui distingue le projet**

- IDE, cours et concepteur d’interface réunis dans un seul outil
- Code réellement exécuté par Python sur l’ordinateur, donc les fenêtres Tkinter et CustomTkinter s’ouvrent vraiment
- Le concepteur d’interface sert aussi à apprendre : le code généré s’affiche et s’allume en même temps que le visuel

**Outils comparables à étudier** : Thonny (IDE pour débutants), Python Tutor (visualisation de l’exécution), Qt Designer, Pygubu et PAGE (concepteurs d’interface).

## Principes pédagogiques

Ces principes guident chaque décision de conception. En cas de doute sur une fonctionnalité, on vérifie qu’elle respecte au moins l’un d’eux.

1. **Apprendre en faisant.** Chaque notion est suivie d’un exercice dans le vrai éditeur, jamais d’un simple quiz.
2. **Une interface qui grandit avec l’élève.** On ne montre un outil qu’au moment où l’élève en a besoin.
3. **L’erreur est un moment d’apprentissage.** Chaque message d’erreur est traduit, expliqué et relié à une leçon.
4. **Voir ce que fait le code.** L’exécution pas à pas rend visibles les variables et le déroulement du programme.
5. **Guider sans donner la réponse.** Les indices sont progressifs ; la solution n’arrive qu’en dernier recours.
6. **Aller vers l’autonomie.** Les projets guidés font le pont entre les exercices et la création libre.
7. **Motiver sans distraire.** La ludification reste légère et au service de l’apprentissage.

## Fonctionnalités

Douze fonctionnalités forment le produit. La colonne Version indique quand chacune arrive (voir la feuille de route).

| Fonctionnalité | Ce que voit l’élève | Version |
| --- | --- | --- |
| Deux modes : Apprendre et Créer | Apprendre : panneau de leçon ouvert, exercices vérifiés. Créer : IDE libre, aide toujours accessible | 1 |
| Erreurs expliquées | Chaque erreur Python traduite en français simple, ligne fautive surlignée, lien vers la leçon liée | 1 |
| Leçons avec correction automatique | Consigne, code de départ, bouton Vérifier, critères cochés au fur et à mesure | 1 |
| Indices progressifs | Indice 1 : une piste. Indice 2 : la notion. Indice 3 : un exemple proche. Solution en dernier | 1 |
| Exécution pas à pas | Le programme avance ligne par ligne, les variables et leurs valeurs s’affichent | 2 |
| Interface qui se dévoile | Au départ : éditeur, Exécuter, console. Débogueur, terminal et concepteur apparaissent avec les leçons concernées | 2 |
| Projets guidés | Calculatrice, jeu de devinettes, carnet d’adresses, découpés en étapes vérifiées | 2 |
| Ludification légère | Carte du parcours, jours consécutifs, quelques badges | 2 |
| Concepteur d’interface | Glisser-déposer de widgets ; le code généré s’affiche à côté et la ligne du widget choisi s’allume | 3, puis 5 (tous les éléments vus dans les cours) |
| Mode Expert | Troisième mode, sans leçons : boutons en icônes, interface plus dense, plusieurs fichiers ouverts, explorateur, terminal, problèmes signalés pendant la frappe | 4 |
| Paquets | Installer, lister et désinstaller des paquets Python avec pip, sans quitter PyLand | 4 |
| Cours approfondis | Python, Tkinter et CustomTkinter au-delà des bases, jusqu’à un grand projet final | 5 |

**Fonctionnalités de base de l’IDE** (dès la version 1) : ouverture et enregistrement de fichiers, coloration syntaxique, autocomplétion, bouton Exécuter, console de sortie et saisie avec `input()`.

**Vérification de Python** (dès la version 1) : au démarrage, l’IDE vérifie qu’une version compatible de Python 3 est installée. Si ce n’est pas le cas, il affiche un guide d’installation adapté au système (Windows, macOS, Linux) avec le lien vers le site officiel python.org, puis propose de revérifier.

**Fonctionnalités ultérieures** : tuteur IA optionnel qui pose des questions plutôt que de donner la réponse, mode enseignant (classes, assignation de leçons, suivi de la progression).

## Architecture technique

PyLand est une application de bureau construite avec des technologies web, qui confie l’exécution du code au Python installé sur l’ordinateur. C’est ce qui permet aux fenêtres Tkinter et CustomTkinter de s’ouvrir réellement.

*Diagram: Le code de l’élève s’exécute dans le vrai Python de l’ordinateur (architecture · application de bureau et Python local)*

| Composant | Choix | Raison |
| --- | --- | --- |
| Enveloppe de l’application | Electron | Technologies web très bien maîtrisées par les outils d’IA |
| Interface | React + TypeScript | Écosystème très riche, idéal pour le vibe coding |
| Éditeur de code | Monaco | L’éditeur de VS Code, complet dès le départ |
| Autocomplétion | Pyright | Analyse Python rapide, fonctionne avec Node.js |
| Exécution | Python installé sur l’ordinateur, processus séparé | Tkinter et CustomTkinter ont besoin d’ouvrir de vraies fenêtres |
| Correction des exercices | pytest, installé dans un environnement virtuel géré par PyLand | Standard en Python, tests faciles à écrire ; pytest n’est pas fourni avec Python |
| Débogueur | debugpy | Utilisé par VS Code, permet l’exécution pas à pas |
| Progression | Base SQLite locale | Simple, fonctionne hors ligne, extensible (badges, statistiques) |

Une version web pour les premières leçons (Python dans le navigateur avec Pyodide) reste possible plus tard, mais sans Tkinter.

## Format des leçons

Le contenu pédagogique vit dans des fichiers simples, séparés du code de l’IDE. On peut ainsi écrire des leçons sans toucher à l’application, et d’autres personnes (des enseignants, par exemple) peuvent contribuer.

**Organisation des dossiers**

```text
lecons/
  03-boucles/
    chapitre.yaml
    02-boucle-for/
      lecon.md        texte de la leçon et consigne
      depart.py       code affiché au départ dans l'éditeur
      tests.py        tests pytest qui vérifient la réponse
      indices.md      les trois indices, du plus vague au plus précis
      solution.py     solution de référence
      meta.yaml       titre, durée, critères affichés, outils débloqués
```

**Fichier meta.yaml (exemple)**

```yaml
titre: La boucle for
duree_minutes: 10
criteres:
  - texte: Utilise une boucle for
    test: test_utilise_for
  - texte: Affiche 1, 2, 3, 4, 5
    test: test_affichage
debloque: []          # outils révélés par la leçon ; noms connus : pas-a-pas, concepteur
lecons_liees_erreurs:
  SyntaxError: 01-bases/04-blocs-indentation
```

**Autres fichiers** : `chapitre.yaml` contient `titre` et, facultativement, `description`. `indices.md` contient trois sections `# Indice 1`, `# Indice 2`, `# Indice 3`. Les noms de dossiers s'écrivent `01-nom` (minuscules sans accent) et fixent l'ordre. Le titre d'une leçon vient de `meta.yaml` : `lecon.md` ne commence pas par un titre.

**Projets guidés** : dans `meta.yaml`, le champ `etapes` (une liste de `titre` + `criteres`) remplace `criteres`. Chaque étape a son sous-dossier `etape-1/`, `etape-2/`… avec `consigne.md`, `indices.md` et `solution.py` ; `lecon.md` présente le projet, `depart.py` et `tests.py` sont communs. Une étape réussie ouvre la suivante.

**Leçons qui travaillent avec des fichiers** : `dossier: true` dans `meta.yaml` donne à la leçon un dossier durable, `Documents/PyLand/Leçons/<chapitre>/<leçon>`, où le programme de l’élève lit et écrit. Les fichiers fournis avec la leçon sont dans son sous-dossier `fichiers/` ; ils sont copiés s’ils manquent, et le bouton Recommencer les remet dans leur état d’origine. PyLand ne supprime jamais un fichier de l’élève. La vérification utilise à chaque fois un dossier jetable.

**Vérification d’un exercice**

1. L’élève clique sur Vérifier.
2. L’IDE lance `tests.py` sur le code de l’élève, dans un processus Python séparé, avec une limite de temps.
3. Chaque test réussi coche le critère correspondant dans le panneau de leçon.
4. Quand tous les critères sont cochés, la leçon est validée et la progression est enregistrée.

**Explications d’erreurs** : un fichier `erreurs.yaml` associe chaque type d’erreur Python (et ses messages fréquents) à une explication en français et à une leçon de rappel.

## Feuille de route

Le projet avance en cinq versions, chacune utilisable et testable. Aucune date n’est fixée : chaque version commence quand la précédente a été testée.

*Diagram: Chaque version livre un outil utilisable par de vrais débutants (feuille de route · 5 versions)*

- **Version 1** : IDE de base et leçons avec correction automatique (publiée)
- **Version 2** : pas à pas, interface qui se dévoile, projets guidés, ludification légère (publiée)
- **Version 3** : leçons Tkinter et CustomTkinter (publiées en 2.1.0), puis concepteur d’interface pour les deux
- **Version 4** : mode Expert
- **Version 5** : cours approfondis et concepteur complet

Le détail des étapes est dans `ROADMAP.md`.

**Premières étapes de la version 1**, dans l’ordre :

1. Application Electron vide qui s’ouvre, avec l’éditeur Monaco
2. Détection de Python et guide d’installation s’il manque ; Bouton Exécuter qui lance Python et console de sortie (avec `input()` et bouton Arrêter)
3. Ouverture et enregistrement de fichiers
4. Panneau de leçon qui lit le dossier des leçons
5. Bouton Vérifier et correction avec pytest
6. Explications d’erreurs en français
7. Indices progressifs et enregistrement de la progression
8. Rédaction des 16 premières leçons (bases, variables, saisie, conditions, boucles, listes, fonctions, un petit projet)

**Leçons à ajouter plus tard** (hors des 16 premières, à planifier après les retours des premiers testeurs) : les dictionnaires, les bases de données SQLite (module `sqlite3`), la lecture et l'écriture de fichiers, les modules et `import` (dont `random`), la gestion des exceptions (`try` / `except`), les classes et les objets. Les leçons sur les interfaces graphiques (Tkinter, CustomTkinter) accompagnent la version 3, et sont approfondies en version 5. Liste ouverte : d'autres sujets pourront s'y ajouter. Plan validé le 30 décembre 2026 : 27 leçons de plus, qui complètent aussi les bases (détail : étape 9 de `ROADMAP.md`).

## Méthode de travail en vibe coding

L’IA écrit l’essentiel du code ; le porteur du projet joue le rôle d’architecte et de testeur. Ces règles évitent que le projet devienne trop gros pour être maîtrisé.

1. **Ce cahier des charges est la référence.** On le donne à l’outil d’IA au début de chaque session de travail importante, et on le met à jour quand une décision change.
2. **Un module à la fois.** Une demande = une fonctionnalité précise (par exemple « le bouton Exécuter et la console »), jamais « fais l’IDE ».
3. **Git dès le premier jour.** Un commit après chaque étape qui fonctionne, pour pouvoir revenir en arrière quand l’IA casse quelque chose.
4. **Des tests en même temps que le code.** On demande à l’IA d’écrire les tests de chaque module et de les lancer avant de considérer l’étape terminée.
5. **Un outil agentique.** Claude Code ou Cursor, qui voient tout le projet et peuvent lancer les commandes, plutôt que du copier-coller dans une conversation.
6. **Comprendre ce qui est produit.** Apprendre à lire le TypeScript au fil du projet ; demander à l’IA d’expliquer tout ce qui n’est pas clair.
7. **Tester avec de vrais débutants** dès la version 1, et laisser leurs retours guider la suite.

**Fichier de contexte du projet** : un fichier `CLAUDE.md` (ou équivalent) à la racine du dépôt résume l’architecture, les conventions et les commandes utiles, pour que l’IA les retrouve à chaque session.

## Risques et questions ouvertes

Le principal risque est l’étendue du projet ; la feuille de route par versions sert à le contenir.

| Risque | Mesure prévue |
| --- | --- |
| Projet trop gros, abandon en cours de route | Versions courtes et utilisables, un module à la fois |
| Python absent ou mal installé sur l’ordinateur de l’élève | Détection au démarrage ; s’il manque, l’IDE affiche un guide d’installation adapté au système, puis revérifie |
| Code de l’élève qui bloque l’IDE (boucle infinie) | Exécution dans un processus séparé, bouton Arrêter, limite de temps pour les tests |
| Rédaction du contenu plus longue que prévu | Format de leçon simple, contributions extérieures, l’IA aide à rédiger les brouillons |
| Mode Expert : gérer plusieurs fichiers touche au cœur de PyLand, bâti autour d’un seul document | Étape à part, avec son propre plan ; les modes Apprendre et Créer doivent rester inchangés |
| Synchronisation visuel ↔ code difficile dans le concepteur | Génération dans un seul sens (visuel vers code) au départ |

**Décisions prises**

- Enveloppe de l’application : Electron
- Python : celui déjà installé sur l’ordinateur de l’élève ; s’il manque, l’IDE guide son installation
- Projet gratuit et libre (open source), code sous licence LGPL 3.0
- Progression enregistrée uniquement sur l’ordinateur, sans compte en ligne
- Un bouton au bas de la liste des leçons réinitialise la progression de **toutes** les leçons (réussites, indices, solutions vues, code des leçons, jours d’apprentissage, badges), après confirmation ; les fichiers enregistrés par l’élève ne sont pas touchés
- Contenu des leçons (dossier `lecons/`) sous licence Creative Commons BY-SA 4.0 (réutilisation libre avec mention de la source ; les versions modifiées restent sous la même licence) ; texte dans `lecons/LICENSE`
- Nom définitif du projet: PyLand
- pytest : installé par PyLand dans un environnement virtuel qui lui est propre (le Python de l’élève reste celui de l’ordinateur), **sans internet** : les fichiers d’installation de pytest sont livrés avec PyLand
- debugpy (exécution pas à pas) : livré et installé de la même façon, dans le même environnement que pytest
- Pas à pas : « Ligne suivante » entre dans les fonctions de l’élève, jamais dans celles de Python ; une leçon à la fin du chapitre sur les boucles débloquera l’outil, dès son ouverture ; en mode Créer, il est toujours visible
- Projets guidés : le nombre secret et la calculatrice (chapitre 8), le carnet d’adresses (chapitre 13), le carnet SQLite (chapitre 17) et le carnet en fenêtre (chapitre 20) sont découpés en trois ou quatre étapes
- Jours d’apprentissage : un jour compte dès qu’une vérification réussit (leçon ou étape, même déjà réussie) ; le total ne baisse jamais, et rien n’est reproché quand la série s’arrête
- Badges : huit, annoncés en une ligne après une vérification et acquis pour de bon ; demander de l’aide n’en fait jamais perdre
- Progression : base SQLite locale
- Version 3 (plan validé le 1er janvier 2027, détail dans `ROADMAP.md`) : d’abord les leçons Tkinter, puis CustomTkinter, puis le concepteur d’interface ; une version 2.1.0 livre ces leçons avant le concepteur
- CustomTkinter (aspect moderne) : livrée avec PyLand et utilisable sans internet, sans modifier le Python de l’élève ; cette version passe avant celle que l’élève aurait installée (un réglage pour choisir est envisagé plus tard)
- Concepteur : un seul fichier `.py`, avec une zone « interface » protégée que seul le concepteur modifie et relit ; placement des éléments dans une grille
- PySide6 abandonné (1er janvier 2027) : une deuxième bibliothèque d’interface compliquerait le projet et risquerait de casser l’existant. Qui la veut l’installe avec pip et utilise Qt Designer, fourni avec elle
- Mode Expert (version 4) : en accès libre, sans leçon à réussir ; icônes avec infobulle (nom et raccourci) ; erreurs toujours expliquées en français, mais repliées ; les modes Apprendre et Créer gardent leurs boutons avec texte
- Autocomplétion Pyright : intégrée à la version 1, en sous-étape 3D de la feuille de route
