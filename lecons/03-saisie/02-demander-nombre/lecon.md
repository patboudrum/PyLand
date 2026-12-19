Ce que renvoie `input()` est **toujours un texte**, même si l'utilisateur tape un nombre. Et avec des textes, `+` ne calcule pas : il les **colle** l'un à l'autre.

```python
a = input("Premier nombre : ")
b = input("Deuxième nombre : ")
print(a + b)
```

Si tu réponds `3` puis `4`, ce programme affiche `34` et non `7`.

Pour obtenir un vrai nombre, on le **convertit** avec `int()` (« entier », en anglais *integer*). `int("5")` donne le nombre `5`. On place souvent `int(...)` directement autour d'`input` :

```python
age = int(input("Quel âge as-tu ? "))
print(age + 1)
```

Si l'utilisateur tape autre chose qu'un nombre (des lettres, par exemple), `int()` ne sait pas convertir et Python affiche une erreur `ValueError`. C'est normal : PyLand l'explique, et on apprendra plus tard à s'en protéger.

## À toi de jouer

Écris un programme qui :

1. demande deux nombres entiers avec `input`, en les convertissant avec `int` ;
2. affiche leur somme.

Si l'utilisateur répond `3` puis `4`, le programme doit afficher le nombre `7`. Tu peux écrire une phrase autour (« La somme est 7 »), mais le **dernier nombre affiché** doit être la somme. PyLand testera plusieurs nombres, y compris négatifs.
