# Indice 1

Ajouter et changer s'écrivent de la même façon : le dictionnaire, la clé entre crochets, `=`, la valeur. Ensuite, avant d'afficher, il faut savoir si le fruit demandé fait partie des clés.

# Indice 2

`stock["kiwis"] = 8` ajoute les kiwis ; fais pareil pour les poires. Puis un `if fruit in stock:` avec un `else:`. Dans le premier cas, affiche `stock[fruit]`, **sans guillemets** autour de `fruit` : c'est la variable qui contient la réponse.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
capitales = {"France": "Paris", "Italie": "Rome"}
capitales["Japon"] = "Tokyo"
pays = input("Quel pays ? ")
if pays in capitales:
    print(capitales[pays])
else:
    print("Je ne sais pas")
```
