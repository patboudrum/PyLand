# Indice 1

Il faut trois phrases SQL, dans l'ordre : une pour changer la quantité, une pour supprimer, une pour tout afficher. Chacune des deux premières a besoin de son propre `WHERE`.

# Indice 2

La première : `UPDATE stock SET quantite = quantite - 1 WHERE nom = ?`, avec la liste `[article]`. La deuxième commence par `DELETE FROM stock` et choisit les lignes où `quantite = 0`. Puis `connexion.commit()`, et enfin une boucle `for nom, quantite in` sur un `SELECT`.

# Indice 3

Un exemple proche, avec un autre sujet (un jeu où l'on perd des vies) :

```python
import sqlite3

joueur = input("Qui a été touché ? ")
connexion = sqlite3.connect("joueurs.db")
connexion.execute("UPDATE joueurs SET vies = vies - 1 WHERE nom = ?", [joueur])
connexion.execute("DELETE FROM joueurs WHERE vies = 0")
connexion.commit()
for nom, vies in connexion.execute("SELECT nom, vies FROM joueurs"):
    print(nom, "a encore", vies, "vies")
connexion.close()
```
