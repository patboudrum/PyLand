# Test de PyLand avec de vrais débutants (étape 8D)

Guide et grille de retours pour l'observateur (Patrick). Objectif : voir où de vrais débutants bloquent, quels indices ils ouvrent, quelles erreurs ils rencontrent, et ce qui les motive ou les décourage. Les retours décident de la suite : leçons à corriger, ordre des prochaines leçons (dictionnaires, SQLite, fichiers…), priorités de l'interface (cahier des charges, règle de travail n° 7).

**Règle d'or : tu observes, tu n'aides pas.** Si le testeur bloque, c'est une information sur PyLand, pas sur lui.

---

## 1. Avant les séances

**Testeurs** : 3 à 5 personnes, qui n'ont jamais programmé (ou presque) : au moins un adolescent, un adulte, un autodidacte. Évite les proches qui connaissent déjà Python. Si possible, une personne sans Python installé, pour tester le guide d'installation (en développement : `PYLAND_SIMULATE_NO_PYTHON=1 npm run dev`).

**Matériel**
- L'installateur Windows (`npm run build:win`, internet requis pour le téléchargement des fichiers de pytest) ou, sinon, ton poste avec `npm run dev`.
- Python 3.13 ou plus récent installé sur le poste du testeur.
- Un dossier de progression **par testeur**, pour ne pas mélanger : lancer PyLand avec `--user-data-dir=C:\PyLand-testeurs\T1` (puis `T2`, etc.). Tout ce que PyLand enregistre (progression, brouillons) est alors dans ce dossier.
- Une feuille de notes par testeur (modèle en section 4), un chronomètre, éventuellement l'enregistrement de l'écran **avec l'accord du testeur**.

**Confidentialité** : PyLand ne collecte rien, tout reste sur l'ordinateur. Dans tes notes, désigne les testeurs par `T1`, `T2`… (âge approximatif et expérience seulement, pas de nom). Dis-leur ce que tu notes et ce que tu en feras.

**Durée** : deux séances de 60 à 75 minutes par testeur, à quelques jours d'écart (la 2e montre aussi ce que la personne a retenu).
- Séance 1 : leçons 1 à 8 (bases, variables, saisie).
- Séance 2 : leçons 9 à 16 (conditions, boucles, listes, fonctions, projet). Le projet est long (25 min annoncées) : il peut déborder sur une 3e séance.

**Durées annoncées** (`duree_minutes` des leçons), pour repérer les écarts :

| Leçons | Durée annoncée |
| --- | --- |
| 1, 2, 3, 4 (bases) | 5 min chacune |
| 5 variables / 6 calculs / 7 texte | 7 / 10 / 8 min |
| 8 demander un texte / 9 demander un nombre | 7 / 10 min |
| 10 si… sinon / 11 plusieurs cas | 10 / 12 min |
| 12 for / 13 while / 14 listes / 15 fonctions | 12 min chacune |
| 16 nombre secret | 25 min |

---

## 2. Déroulement d'une séance

1. **Accueil (5 min)** : « Ce n'est pas toi qu'on teste, c'est le logiciel. Pense à voix haute : dis ce que tu comprends, ce qui t'étonne, ce qui t'agace. Je ne répondrai pas aux questions sur le logiciel, mais je les note. » Pas de démonstration.
2. **Consigne unique** : « Apprends Python avec ce logiciel. Commence par la première leçon. » Rien de plus.
3. **Observation (le gros de la séance)** : tu remplis la grille leçon par leçon (section 4).
   - Laisse bloquer **au moins 3 minutes** avant d'intervenir. Si tu interviens, note l'heure, ce que tu as dit, et ce que PyLand aurait dû faire à ta place.
   - Si le testeur abandonne ou s'énerve : note la leçon et ce qu'il dit, puis propose de passer à la suivante.
4. **Entretien final (10 min)** : questions de la section 5, posées sans orienter.
5. **Relevé de la progression** (section 6) juste après, avant de fermer ou relancer quoi que ce soit.

---

## 3. Ce que PyLand note tout seul, et ce qu'il faut noter à la main

**Noté par PyLand** (dans `progression.db`) : leçon réussie et quand, nombre d'indices ouverts (0 à 3), solution vue, dernière ouverture, dernier brouillon de code.

**À noter à la main** (PyLand ne le sait pas) : temps passé, nombre de clics sur Vérifier, erreurs Python rencontrées, endroits où le testeur est perdu, ce qu'il dit, ce qu'il ne trouve pas dans l'interface, ses réactions.

---

## 4. Grille d'observation (à copier pour chaque testeur)

**Testeur** : T__ — âge approximatif : __ — expérience : aucune / un peu / ___ — date : __ — séance : 1 / 2

### Au lancement (une fois)

| Question | Réponse |
| --- | --- |
| Python détecté sans problème ? (sinon : le guide d'installation a-t-il suffi ?) | |
| Comprend-il qu'il est en mode « Apprendre » ? Remarque-t-il le choix Apprendre / Créer ? | |
| Trouve-t-il tout seul le bouton Exécuter ? la console ? | |
| Premières hésitations, premières phrases | |

### Par leçon (une ligne par leçon)

Légende : **T** = temps en minutes ; **V** = nombre de clics sur Vérifier ; **I** = indices ouverts (0–3) ; **Sol** = solution vue (O/N) ; **Err** = erreurs Python rencontrées (type) ; **Expl** = a lu l'explication de PyLand ? (O/N) et elle a aidé ? (O/N) ; **Aide** = nombre d'interventions de l'observateur ; **D** = difficulté ressentie 1 (facile) à 5 (très dur) ; **P** = plaisir 1 à 5.

| N° | Leçon | T | V | I | Sol | Err | Expl | Aide | D | P | Où il bloque / ce qu'il dit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Afficher un message | | | | | | | | | | |
| 2 | Plusieurs lignes | | | | | | | | | | |
| 3 | Les commentaires | | | | | | | | | | |
| 4 | Ma première erreur | | | | | | | | | | |
| 5 | Les variables | | | | | | | | | | |
| 6 | Les calculs | | | | | | | | | | |
| 7 | Le texte | | | | | | | | | | |
| 8 | Demander un texte | | | | | | | | | | |
| 9 | Demander un nombre | | | | | | | | | | |
| 10 | Si… sinon | | | | | | | | | | |
| 11 | Plusieurs cas | | | | | | | | | | |
| 12 | for et range | | | | | | | | | | |
| 13 | while | | | | | | | | | | |
| 14 | Les listes | | | | | | | | | | |
| 15 | Les fonctions | | | | | | | | | | |
| 16 | Le nombre secret | | | | | | | | | | |

### Pour chaque blocage, noter précisément

- **Quoi** : ce qu'il essayait de faire, ce qu'il a écrit (copie ou capture du code).
- **Cause probable** : il n'a pas compris le texte / l'exercice / l'interface / le message d'erreur / le message de Vérifier.
- **Comment il s'en est sorti** : tout seul, avec un indice (lequel), avec la solution, avec toi, abandon.

---

## 5. Questions de l'entretien final

1. Qu'est-ce qui t'a le plus plu ? le plus agacé ?
2. À quel moment as-tu été le plus perdu ? Qu'est-ce qui t'aurait aidé ?
3. Les textes des leçons : trop longs, trop courts, clairs ? Les as-tu lus en entier ?
4. Les exercices : trop faciles, trop difficiles ? Une leçon t'a-t-elle paru injuste ?
5. Quand Vérifier disait que ce n'était pas bon, le message t'expliquait-il quoi faire ?
6. Les indices : as-tu osé les ouvrir ? Étaient-ils utiles ? Y en avait-il trop, pas assez ?
7. Quand ton programme plantait, l'explication en français t'a-t-elle aidé ?
8. Qu'as-tu retenu ? (Demande-lui d'expliquer `if`, `while` ou `return` avec ses mots.)
9. Aurais-tu envie de continuer seul ? Pour faire quoi ?
10. Qu'est-ce qui manque ? (Une leçon, un outil, un exemple…) Recommanderais-tu PyLand ?

---

## 6. Relevé de la progression après la séance

PyLand (fermé ou ouvert) enregistre dans `progression.db`, dans le dossier de `--user-data-dir`. Depuis PowerShell, en **lecture seule** :

```powershell
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync(process.argv[1],{readOnly:true}); console.table(db.prepare('SELECT lesson_id, validated_at, hints_used, solution_viewed, last_opened_at FROM lesson_progress ORDER BY lesson_id').all())" "C:\PyLand-testeurs\T1\progression.db"
```

Recopie le résultat dans ta feuille (colonnes I, Sol, réussite). Pour voir le dernier code non terminé d'une leçon : `SELECT lesson_id, code FROM lesson_drafts`. Ne modifie jamais le fichier.

Limite : PyLand ne garde ni le temps passé ni le nombre de clics sur Vérifier ni les erreurs rencontrées. Si ces données se révèlent précieuses, on pourra ajouter plus tard un petit journal local (sans rien envoyer en ligne) ; pour l'instant, c'est ton observation qui les fournit.

---

## 7. Points précis à surveiller (hypothèses issues de l'écriture des leçons)

À vérifier en observant, sans les suggérer au testeur :

- **Interface** : trouve-t-il le champ de saisie de la console pour répondre à `input()` (leçons 8, 9, 10…) ? Comprend-il qu'il faut appuyer sur Entrée ? Sait-il arrêter un programme qui ne s'arrête pas (boucle infinie, leçon 13) ? Découvre-t-il F5 (exécuter / arrêter) et F6 (vérifier) ? Comprend-il ce que fait « Recommencer » ? Remarque-t-il le lien « Revoir la leçon » sous une erreur, et le suit-il ?
- **Éditeur** : les guillemets et parenthèses refermés tout seuls par l'éditeur le gênent-ils ? L'indentation automatique après `:` (leçon 10) fonctionne-t-elle et le surprend-elle ? Utilise-t-il Tab / Maj+Tab ?
- **Leçon 4** : lit-il l'explication de PyLand, ou seulement le message en anglais de Python ? Fait-il le lien entre la ligne surlignée et l'erreur ?
- **Leçon 6** : l'énoncé demande « sans autre texte » (un nombre par ligne, pas de « Total : 24 »). Est-ce trop strict ? Le message d'échec suffit-il ?
- **Leçon 9** : l'erreur `ValueError` quand on tape des lettres est annoncée comme normale : est-ce que cela rassure ?
- **Critères de forme** : un programme correct qui échoue seulement sur « utilise `if` / `else` », « utilise `elif` », « `for` avec `range` », « `while` », « `append` » (leçons 10 à 14) : le testeur comprend-il pourquoi, ou se sent-il injustement refusé ?
- **Leçons 12 à 15** : `range(1, 11)` et le 11 exclu (12) ; boucle qui ne s'arrête pas (13) ; première position = 0 (14) ; `return` contre `print` (15). Ce sont les pièges attendus : note combien tombent dedans.
- **Indices** : ouvre-t-il les trois d'affilée sans réfléchir ? Va-t-il à la solution sans essayer ? La solution l'aide-t-elle ou copie-t-il ?
- **Leçon 16** : autonomie (pas de code à compléter), durée réelle par rapport aux 25 minutes, nombre d'indices ouverts.
- **Motivation** : à quel moment le testeur sourit, soupire, regarde l'heure ? Veut-il continuer après la dernière leçon d'une séance ?

---

## 8. Synthèse et décisions

Après chaque série de séances, remplis le tableau suivant (une ligne par leçon, en regroupant les testeurs) :

| Leçon | Réussite 1re vérif. | Indices 3/3 ouverts | Solution vue | Temps réel / annoncé | Blocages fréquents | Décision |
| --- | --- | --- | --- | --- | --- | --- |

**Signaux d'alerte** (une leçon à revoir en priorité) :
- plus de la moitié des testeurs ouvrent les trois indices ;
- plus d'un testeur sur trois voit la solution ;
- le temps réel dépasse le double du temps annoncé ;
- un même blocage chez deux testeurs ou plus ;
- un testeur abandonne sur cette leçon.

**Décisions possibles** : réécrire le texte ou l'exercice ; ajuster un indice ou un message de Vérifier ; assouplir un test (ex. accepter des libellés autour des nombres, leçon 6) ; ajouter un exemple ; couper ou fusionner une leçon ; corriger l'interface (ce qui n'a pas été trouvé sans aide) ; ajouter une explication dans `erreurs.yaml` pour les erreurs réellement rencontrées.

**Pour la suite du projet** : note aussi ce que les testeurs demandent (dictionnaires ? fichiers ? jeux ? interfaces graphiques ?) et ce qu'ils veulent créer en mode Créer. C'est ce qui fixe l'ordre des prochaines leçons et le contenu de la version 2 (exécution pas à pas, interface qui se dévoile, projets guidés, ludification légère).
