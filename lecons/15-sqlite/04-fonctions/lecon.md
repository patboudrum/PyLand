Tes phrases SQL se mélangent au reste du programme : questions, affichage, calculs. Dans un vrai logiciel, on les range dans des **fonctions**, une par action. Le programme devient facile à lire, et chaque phrase SQL n'est écrite qu'une fois.

Chaque fonction reçoit la `connexion` en paramètre :

```python
import sqlite3

def ajouter_animal(connexion, nom, age):
    connexion.execute("INSERT INTO animaux VALUES (?, ?)", [nom, age])
    connexion.commit()

def tous_les_animaux(connexion):
    return connexion.execute("SELECT nom, age FROM animaux ORDER BY nom").fetchall()
```

La première **agit** : elle change la base et ne renvoie rien. La seconde **répond** : elle renvoie une liste avec `return`, et n'affiche rien. C'est le programme qui décide quoi en faire.

## Prendre une seule ligne

`fetchone()` donne seulement la **première** ligne trouvée. S'il n'y en a aucune, il donne `None`, qui veut dire « rien » :

```python
def age_de(connexion, nom):
    ligne = connexion.execute("SELECT age FROM animaux WHERE nom = ?", [nom]).fetchone()
    if ligne is None:
        return 0
    return ligne[0]
```

Une ligne se lit comme une liste : même avec une seule colonne, il faut écrire `ligne[0]`.

Pour trouver le plus grand, l'astuce est simple : range du plus grand au plus petit avec `ORDER BY ... DESC`, puis prends la première ligne.

## À toi de jouer

Le programme de départ garde les scores d'un jeu. Tout est prêt, sauf les trois fonctions. Écris-les :

1. `ajouter(connexion, nom, points)` ajoute une ligne dans la table `scores` et l'enregistre ;
2. `classement(connexion)` renvoie la liste des lignes (nom et points), du meilleur score au moins bon ;
3. `record(connexion)` renvoie le meilleur nombre de points, ou `0` si la table est vide.

PyLand essaiera tes fonctions avec une autre base : utilise bien le paramètre `connexion`.
