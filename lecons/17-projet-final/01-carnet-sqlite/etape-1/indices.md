# Indice 1

Tu as déjà écrit ce programme ! Ouvre ton premier carnet d'adresses et regarde sa boucle : seul le numéro du choix qui arrête le programme a changé.

# Indice 2

Écris `while True:`. Dedans : `afficher_menu()`, la question, puis un `if` / `else`. Le choix `5` affiche son message, puis fait un `break`. `connexion.close()` se place **après** la boucle, sans décalage.

# Indice 3

Un exemple proche, avec un autre sujet (un magasin) :

```python
import sqlite3

connexion = sqlite3.connect("magasin.db")
while True:
    action = input("o : ouvrir, q : quitter ? ")
    if action == "o":
        print("Le magasin est ouvert")
    elif action == "q":
        print("Fermeture")
        break
    else:
        print("Je ne connais pas cette action")
connexion.close()
```
