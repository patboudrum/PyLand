Pour interroger une base, on utilise `SELECT` (« choisis »). La boucle `for` donne les lignes trouvées une par une, comme avec `items()` :

```python
import sqlite3

connexion = sqlite3.connect("animaux.db")
for nom, age in connexion.execute("SELECT nom, age FROM animaux"):
    print(nom, ":", age)
connexion.close()
```

Après `SELECT`, on écrit les colonnes voulues ; après `FROM` (« de »), la table.

La force du SQL, c'est qu'on décrit **ce qu'on veut**, et la base s'occupe de chercher :

- `WHERE` (« où ») garde seulement les lignes qui remplissent une condition ;
- `ORDER BY` (« ranger par ») les met dans l'ordre. Ajoute `DESC` pour l'ordre inverse, du plus grand au plus petit.

```python
minimum = 5
phrase = "SELECT nom, age FROM animaux WHERE age >= ? ORDER BY age"
animaux = connexion.execute(phrase, [minimum]).fetchall()
```

Ces mots se placent toujours dans cet ordre : `SELECT`, `FROM`, `WHERE`, `ORDER BY`. Attention, en SQL, « égal » s'écrit avec **un seul** signe : `WHERE nom = ?`.

`fetchall()` range toutes les lignes trouvées dans une **liste**. C'est pratique pour savoir s'il y en a : `len(animaux) == 0` veut dire que rien ne correspond.

## À toi de jouer

PyLand a placé une base `films.db` dans le dossier de la leçon. Elle contient une table `films`, avec les colonnes `titre` et `annee`. Le programme de départ demande une année. Complète-le :

1. cherche les films sortis cette année-là **ou après**, du plus ancien au plus récent ;
2. affiche chaque film trouvé sur sa ligne, avec son titre et son année ;
3. s'il n'y en a aucun, affiche `Aucun film`.

Avec la réponse `2000`, il affiche :

```text
Le Voyage de Chihiro : 2001
Vice-versa : 2015
```
