# Feuille de route détaillée – PyLand

Ce fichier détaille, étape par étape, ce qui est fait et ce qui vient. Il complète la feuille de route du [cahier des charges](docs/cahier-des-charges.md), qui reste la référence : en cas de désaccord, c'est le cahier des charges qui l'emporte.

**Légende** : ✅ terminé · 🔄 en cours · ⬜ à faire · ❓ à décider

**Fonctionnement** : une étape = un module. Chaque sous-étape se termine par des tests, un commit, puis un arrêt pour que Patrick teste avant de continuer. Ce fichier est mis à jour à la fin de chaque sous-étape.

> Le détail est précis pour l'étape en cours et la suivante, puis de plus en plus approximatif. Les sous-étapes lointaines sont des **propositions** à réviser quand leur tour viendra.

## Vue d'ensemble

| Version | Objectif | État |
| --- | --- | --- |
| **1** | IDE de base + leçons avec correction automatique | 🔄 étape 2 sur 8 |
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

### ⬜ Étape 2 : exécuter du code (bouton Exécuter, console, `input()`, bouton Arrêter)

*Prochaine étape.* L'élève écrit du code, clique sur Exécuter et voit le résultat.

- ⬜ **2A** Lancer un programme Python dans un processus séparé
  - Le code de l'éditeur est écrit dans un fichier temporaire, puis lancé avec le Python détecté (en mode sans tampon, pour que la sortie arrive en direct)
  - La sortie standard et les erreurs reviennent à l'interface par IPC
  - Tests : exécution d'un programme simple, d'un programme qui échoue, d'un programme absent
- ⬜ **2B** Console de sortie et boutons Exécuter / Arrêter
  - Panneau de console sous l'éditeur, sortie normale et erreurs distinguées par la couleur
  - Bouton Exécuter qui devient Arrêter pendant l'exécution, raccourci F5
  - Arrêt fiable d'une boucle infinie (sous Windows, il faut arrêter aussi les processus enfants)
- ⬜ **2C** Saisie avec `input()`
  - Champ de saisie dans la console, la réponse est envoyée au programme
  - Test avec un programme qui pose plusieurs questions à la suite
- ⬜ **2D** Fenêtres graphiques et cas limites
  - Vérifier qu'une fenêtre Tkinter s'ouvre vraiment et qu'Arrêter la ferme
  - Sortie très volumineuse (ne pas figer l'interface), caractères accentués, code de sortie affiché

**Fin d'étape** : un élève peut écrire `name = input()` + `print(...)`, lancer, répondre, arrêter une boucle infinie, et ouvrir une fenêtre Tkinter.

### ⬜ Étape 3 : ouverture et enregistrement de fichiers

- ⬜ **3A** Ouvrir un fichier `.py` et enregistrer (boîtes de dialogue système, lecture/écriture côté processus principal)
- ⬜ **3B** Nouveau fichier, Enregistrer sous, nom du fichier affiché, indicateur « modifié », confirmation avant de fermer avec des changements non enregistrés
- ⬜ **3C** Exécuter le fichier enregistré à sa vraie place (les chemins relatifs et les `import` entre fichiers fonctionnent)
- ❓ **3D** Autocomplétion avec Pyright : le cahier des charges la place dans la version 1 mais pas dans une étape précise. Je propose de la mettre ici, une fois les fichiers gérés (voir « Questions ouvertes »)

### ⬜ Étape 4 : panneau de leçon qui lit le dossier des leçons

- ⬜ **4A** Lecteur de leçons : lit `chapitre.yaml`, `lecon.md`, `depart.py`, `meta.yaml`, `indices.md` avec validation et messages clairs si un fichier est mal formé
- ⬜ **4B** Panneau de leçon : affichage du texte (Markdown), code de départ chargé dans l'éditeur, liste des chapitres et leçons
- ⬜ **4C** Deux modes **Apprendre** / **Créer** (panneau de leçon ouvert ou non)
- ⬜ **4D** Une leçon d'essai complète pour valider le format de bout en bout

### ⬜ Étape 5 : bouton Vérifier et correction avec pytest

- ⬜ **5A** Lancer `tests.py` sur le code de l'élève dans un processus séparé, avec limite de temps (boucle infinie = échec propre, pas de blocage)
- ⬜ **5B** Lire les résultats test par test (quel critère est réussi ou échoué)
- ⬜ **5C** Critères cochés au fur et à mesure dans le panneau de leçon, message quand tout est réussi
- ⬜ **5D** Leçon validée : état conservé pour l'étape 7
- ❓ Point à décider avant 5A : comment obtenir pytest chez l'élève (voir « Questions ouvertes »)

### ⬜ Étape 6 : explications d'erreurs en français

- ⬜ **6A** Analyse des erreurs Python (type, message, ligne) à partir de la sortie d'erreur
- ⬜ **6B** `erreurs.yaml` : association type d'erreur et message fréquent → explication en français + leçon de rappel
- ⬜ **6C** Affichage dans la console, ligne fautive surlignée dans l'éditeur
- ⬜ **6D** Lien vers la leçon liée (champ `lecons_liees_erreurs`)
- ⬜ **6E** Rédaction des explications pour les erreurs les plus courantes des débutants (`SyntaxError`, `IndentationError`, `NameError`, `TypeError`, `ZeroDivisionError`, `IndexError`, `ValueError`...)

### ⬜ Étape 7 : indices progressifs et progression

- ⬜ **7A** Boutons d'indices : indice 1 (piste), indice 2 (notion), indice 3 (exemple proche), solution en tout dernier recours avec confirmation
- ⬜ **7B** Enregistrement de la progression en local (leçons validées, indices utilisés, dernière leçon ouverte)
- ⬜ **7C** Reprendre là où l'élève s'était arrêté au prochain lancement
- ❓ Choix du format : JSON ou SQLite (voir « Questions ouvertes »)

### ⬜ Étape 8 : rédaction des 10 à 15 premières leçons

- ⬜ **8A** Plan des chapitres (proposition à valider avec Patrick) : bases et `print`, variables, nombres et texte, `input`, conditions, boucles `for`, boucles `while`, listes, fonctions, un premier petit projet
- ⬜ **8B** Rédaction leçon par leçon : texte, code de départ, tests, trois indices, solution, métadonnées
- ⬜ **8C** Relecture : chaque leçon passe ses propres tests avec `solution.py` et échoue avec `depart.py`
- ⬜ **8D** Test avec de vrais débutants et retours (principe 7 de la méthode de travail)

### Avant de passer à la version 2

- ⬜ Installateur Windows (`npm run build:win`) installable et testé sur une machine sans l'environnement de développement
- ⬜ Choix et ajout des licences (code libre, leçons en Creative Commons)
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

## Questions ouvertes

Points à trancher avant l'étape concernée.

| Question | Avant l'étape | Pistes |
| --- | --- | --- |
| **Comment obtenir pytest** chez l'élève ? Le cahier des charges utilise le Python de l'ordinateur, mais pytest n'est pas inclus avec Python | 5 | (a) installer pytest dans un environnement virtuel géré par PyLand, (b) fournir un petit lanceur de tests maison avec le même format que `tests.py`, (c) demander `pip install pytest` à l'élève. La piste (a) semble la plus propre ; elle touche à la règle « pip plus tard » du cahier des charges |
| **Où placer l'autocomplétion Pyright ?** Dans la version 1 selon le cahier des charges, mais dans aucune des 8 étapes | 3 | Proposition : sous-étape 3D. Pyright demandera aussi de l'embarquer avec l'application (Node.js) |
| **Format de la progression** : JSON ou SQLite | 7 | JSON suffit pour la version 1 (simple, lisible, aucune dépendance) ; SQLite si on prévoit beaucoup de données (badges, statistiques) |
| **Licences** : choix de la licence du code libre, et de la variante Creative Commons des leçons | avant la fin de la version 1 | Pas encore de fichier `LICENSE` dans le dépôt |
| **Plan des 10 à 15 leçons** | 8 | À rédiger avec Patrick (voir 8A) |
| **Où ranger les leçons** dans le dépôt et dans l'application installée (`lecons/` à la racine ?) | 4 | Proposition : `lecons/` à la racine du dépôt, copié dans les ressources de l'application au moment du build |

## Dernière mise à jour

Étape 1 terminée (1A, 1B, 1C). Prochaine étape : 2A.
