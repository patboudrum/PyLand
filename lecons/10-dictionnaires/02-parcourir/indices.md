# Indice 1

La boucle doit recevoir deux choses à chaque tour : l'article et son prix. Le total s'affiche une seule fois, donc **après** la boucle, sans décalage.

# Indice 2

`for article, prix in panier.items():` donne les deux. Dans la boucle, un `print` avec une f-string qui contient `article` et `prix`. Pour le total, `sum(panier.values())` additionne tous les prix.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
scores = {"Léa": 30, "Tom": 25}
for joueur, points in scores.items():
    print(f"{joueur} : {points}")
print("Meilleur score :", max(scores.values()))
```
