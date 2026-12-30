Dans une liste, on retrouve un élément par sa **position**. Dans un **dictionnaire**, on le retrouve par un nom, appelé **clé**. On l'écrit entre accolades, avec des paires `clé: valeur` :

```python
ages = {"Léa": 12, "Tom": 15}
print(ages["Tom"])
```

Ce programme affiche `15`. Les crochets contiennent la clé, et non une position.

Pour **ajouter** une paire ou **changer** une valeur, on écrit la même chose :

```python
ages["Zoé"] = 9
ages["Léa"] = 13
```

`"Zoé"` n'existait pas : la paire est ajoutée. `"Léa"` existait déjà : sa valeur est remplacée.

Demander une clé absente provoque une erreur `KeyError`. Pour l'éviter, vérifie d'abord avec `in` :

```python
if "Max" in ages:
    print(ages["Max"])
else:
    print("Je ne connais pas Max")
```

Plus court : `ages.get("Max", 0)` donne la valeur de la clé ou, si elle est absente, ce que tu as écrit en second (ici `0`).

## À toi de jouer

Le programme de départ contient le `stock` d'un magasin et demande un fruit. Complète-le :

1. ajoute `"kiwis"`, avec la quantité `8` ;
2. change la quantité de `"poires"` : il en reste maintenant `4` ;
3. affiche la quantité du fruit demandé ou, s'il n'est pas dans le stock, `Inconnu`.

Par exemple, la réponse `pommes` affiche `5`, et la réponse `bananes` affiche `Inconnu`.
