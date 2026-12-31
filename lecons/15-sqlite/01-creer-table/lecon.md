Un fichier JSON convient pour un petit carnet. Mais avec des milliers d'informations, il faut un outil fait pour ça : une **base de données**. Beaucoup d'applications de ton téléphone en utilisent une, nommée **SQLite**. Python la connaît déjà.

Une base contient des **tables**. Une table ressemble à un tableau : des colonnes, qui ont un nom, et une ligne par élément.

| nom | age |
| --- | --- |
| Rex | 3 |
| Mina | 8 |

On parle à la base dans une autre langue, le **SQL**. On écrit chaque phrase SQL dans un texte, et `execute` l'envoie :

```python
import sqlite3

connexion = sqlite3.connect("animaux.db")
connexion.execute("CREATE TABLE IF NOT EXISTS animaux (nom TEXT, age INTEGER)")

nom = "Rex"
connexion.execute("INSERT INTO animaux VALUES (?, ?)", [nom, 3])

connexion.commit()
connexion.close()
```

- `connect` ouvre la base. Le fichier est créé s'il n'existe pas.
- `CREATE TABLE IF NOT EXISTS` crée la table, seulement si elle n'existe pas encore. Pour chaque colonne, on donne son nom et son type : `TEXT` (texte) ou `INTEGER` (nombre entier).
- `INSERT INTO ... VALUES` ajoute une ligne.
- `commit()` **enregistre** les changements. Si tu l'oublies, tout est perdu, sans aucun message d'erreur !
- `close()` ferme la base.

## Les points d'interrogation

Chaque `?` garde une place. Les valeurs suivent dans une liste, dans le même ordre que les colonnes. Ne colle jamais une variable directement dans la phrase SQL, avec `+` ou une f-string : une simple apostrophe, comme dans `L'ours`, casserait la phrase. Pire, une personne mal intentionnée pourrait y glisser ses propres ordres. Avec `?`, aucun risque.

## À toi de jouer

Le programme de départ demande un film. Complète-le pour qu'il l'enregistre dans la base `films.db` :

1. ouvre la base, et crée si besoin la table `films`, avec les colonnes `titre` (texte) et `annee` (nombre entier) ;
2. ajoute le film avec des `?` ;
3. enregistre et ferme la base.

Une base ne se lit pas avec le Bloc-notes : tu apprendras à l'interroger dans la prochaine leçon.
