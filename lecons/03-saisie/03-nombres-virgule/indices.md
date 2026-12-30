# Indice 1

Les deux réponses ne se convertissent pas de la même façon : le prix peut avoir une virgule, la quantité est un nombre entier. Ensuite, un seul calcul, puis un affichage soigné.

# Indice 2

`float(input("..."))` pour le prix, `int(input("..."))` pour la quantité. Range la multiplication dans une variable `total`, puis affiche-la dans une f-string avec `:.2f` juste après son nom, à l'intérieur des accolades.

# Indice 3

Un exemple proche, avec un autre calcul :

```python
longueur = float(input("Longueur : "))
moitie = longueur / 2
print(f"La moitié : {moitie:.2f}")
```
