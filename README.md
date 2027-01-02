# PyLand

**Apprendre Python en français, en écrivant de vrais programmes.**

PyLand est un logiciel gratuit et libre pour les débutants, ados ou adultes. Les leçons, l'éditeur de code et la correction automatique sont réunis dans une seule fenêtre.

**[Télécharger PyLand pour Windows](https://github.com/patboudrum/PyLand/releases/latest)**

![Le pas à pas : la ligne en cours est surlignée et les variables s'affichent à côté du code](docs/images/pas-a-pas.png)

## Ce que tu peux faire

- **Apprendre en pratiquant** : 57 leçons en 20 chapitres, du premier `print` aux bases de données, aux classes et aux fenêtres. Chaque leçon se termine par un exercice corrigé automatiquement.
- **Comprendre tes erreurs** : les messages de Python sont expliqués en français, avec des pistes et souvent la leçon à revoir.
- **Voir ton programme avancer** : le pas à pas exécute une ligne à la fois et montre les variables qui changent.
- **Avancer sans rester bloqué** : trois indices par exercice, du plus vague au plus précis. La solution ne vient qu'en dernier recours.
- **Réaliser des projets guidés** : un nombre secret, une calculatrice et des carnets d'adresses, jusqu'au carnet avec sa fenêtre et sa base de données, étape par étape.
- **Ouvrir de vraies fenêtres** : des boutons, des champs et des menus avec Tkinter, puis un aspect moderne avec CustomTkinter, livré avec PyLand.
- **Dessiner tes fenêtres** : le concepteur place les éléments à la souris et écrit le code de la fenêtre sous tes yeux. À toi d'écrire ce que font les boutons.
- **Créer librement** : le mode Créer est un éditeur Python complet pour tes propres programmes.

![Le concepteur : une fenêtre dessinée à la souris, avec son code à côté](docs/images/concepteur.png)

![Une leçon sur CustomTkinter, avec la fenêtre de réglages ouverte par le programme](docs/images/fenetres.png)

![La carte du parcours : avancement, bouton Continuer et chapitres](docs/images/parcours.png)

## Installation

1. Télécharge l'installateur (`.exe`) sur la [page de la dernière version](https://github.com/patboudrum/PyLand/releases/latest), puis lance-le.
2. L'installateur n'est pas signé. Si Windows affiche un avertissement, clique sur « Informations complémentaires », puis sur « Exécuter quand même ».
3. PyLand utilise le Python de ton ordinateur, en version 3.13 ou plus récente. S'il manque, PyLand t'explique comment l'installer.

Une fois PyLand et Python installés, tout fonctionne sans internet. Il n'y a pas de compte à créer : ta progression reste sur ton ordinateur.

Seule la version Windows est testée et publiée pour le moment.

## Signaler un problème ou proposer une idée

Ouvre un ticket dans les [Issues](https://github.com/patboudrum/PyLand/issues). Pour un problème, indique ce que tu faisais, ce que tu attendais et ce qui s'est passé.

## Pour les développeurs

PyLand est construit avec Electron, React, TypeScript et Monaco. Il faut Node.js 24, Python 3.13 ou plus récent, et Git.

```sh
git clone https://github.com/patboudrum/PyLand.git
cd PyLand
npm install
npm run fetch:wheels
npm run dev
```

`fetch:wheels` télécharge pytest et debugpy, nécessaires à la correction des exercices et au pas à pas, ainsi que CustomTkinter, livré avec PyLand.

| Commande            | Rôle                                                       |
| ------------------- | ---------------------------------------------------------- |
| `npm test`          | Lance les tests (sous Windows, à lancer depuis PowerShell) |
| `npm run typecheck` | Vérifie les types                                          |
| `npm run lint`      | Vérifie le style du code                                   |
| `npm run build:win` | Construit l'installateur Windows dans `dist/`              |

Les leçons sont de simples fichiers dans [`lecons/`](lecons/), séparés du code. Leur format et les choix du projet sont décrits dans le [cahier des charges](docs/cahier-des-charges.md), et la suite prévue dans la [feuille de route](ROADMAP.md).

## Licences

- **Code** : [LGPL 3.0](LICENSE)
- **Leçons** : [Creative Commons BY-SA 4.0](lecons/LICENSE)
- **Bibliothèques Python livrées avec l'application** : CustomTkinter (MIT), darkdetect (BSD 3 clauses) et packaging (Apache 2.0 ou BSD 2 clauses) ; leurs licences sont dans le dossier `bibliotheques` de l'application
