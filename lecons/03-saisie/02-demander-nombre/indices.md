# Indice 1

`input()` donne du texte, pas un nombre. Avant d'additionner, il faut convertir chaque réponse en nombre entier.

# Indice 2

`int(texte)` transforme un texte en nombre entier : `int("5")` donne `5`. On peut l'écrire directement autour de la question : `int(input("..."))`. Fais-le pour chacun des deux nombres.

# Indice 3

Un exemple proche, avec un autre calcul :

```python
largeur = int(input("Largeur : "))
hauteur = int(input("Hauteur : "))
print(largeur * hauteur)
```
