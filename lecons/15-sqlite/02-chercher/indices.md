# Indice 1

Commence simplement : affiche tous les films avec un `SELECT` et une boucle. Quand cela marche, ajoute la condition, puis l'ordre. « Cette année ou après » s'écrit `>=`.

# Indice 2

La phrase a quatre morceaux : `SELECT titre, annee`, `FROM films`, `WHERE annee >= ?`, `ORDER BY annee`. Donne `[annee_minimum]` après la phrase, puis ajoute `.fetchall()` pour obtenir une liste. Si sa longueur est `0`, affiche `Aucun film` ; sinon, parcours-la.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import sqlite3

connexion = sqlite3.connect("villes.db")
maximum = int(input("Combien d'habitants au plus ? "))
phrase = "SELECT nom, habitants FROM villes WHERE habitants <= ? ORDER BY habitants DESC"
villes = connexion.execute(phrase, [maximum]).fetchall()
if len(villes) == 0:
    print("Aucune ville")
for nom, habitants in villes:
    print(nom, ":", habitants)
connexion.close()
```
