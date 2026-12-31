# Indice 1

Cinq lignes suffisent, toujours dans cet ordre : ouvrir, créer la table, insérer, enregistrer, fermer. L'exemple de la leçon a exactement la même forme.

# Indice 2

`connexion = sqlite3.connect("films.db")` ouvre la base. Puis deux `connexion.execute(...)` : un `CREATE TABLE IF NOT EXISTS films (...)` avec les deux colonnes, et un `INSERT INTO films VALUES (?, ?)` suivi de la liste `[titre, annee]`. Termine par `connexion.commit()` et `connexion.close()`, sans oublier les parenthèses.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import sqlite3

ville = input("Ville ? ")
habitants = int(input("Habitants ? "))
connexion = sqlite3.connect("villes.db")
connexion.execute("CREATE TABLE IF NOT EXISTS villes (nom TEXT, habitants INTEGER)")
connexion.execute("INSERT INTO villes VALUES (?, ?)", [ville, habitants])
connexion.commit()
connexion.close()
```
