`int()` ne connaît que les nombres entiers. Pour un prix ou une taille, il faut un **nombre à virgule**, que Python appelle `float`. Attention : en Python, la virgule s'écrit avec un **point**.

```python
taille = float(input("Ta taille en mètres : "))
print(taille + 0.1)
```

`float("1.5")` donne le nombre `1.5`. Avec `1,5`, Python affiche une erreur `ValueError`.

Les calculs à virgule donnent parfois trop de chiffres : `0.1 * 3` affiche `0.30000000000000004` ! C'est normal, l'ordinateur calcule avec de minuscules arrondis. Pour **afficher** un nombre avec deux chiffres après la virgule, ajoute `:.2f` dans les accolades d'une f-string :

```python
prix = 4.5
print(f"Prix : {prix:.2f}")
```

Ce programme affiche `Prix : 4.50`.

Il existe aussi `round(nombre, 2)`, qui **calcule** un arrondi, mais il n'ajoute pas les zéros de la fin : `round(4.5, 2)` donne `4.5`.

## À toi de jouer

Écris un programme qui :

1. demande le prix d'un article, qui peut avoir une virgule ;
2. demande la quantité, un nombre entier ;
3. affiche le total à payer, avec **deux chiffres après la virgule**.

Si l'utilisateur répond `2.5` puis `3`, le programme doit afficher `7.50`. Tu peux écrire une phrase autour, mais le **dernier nombre affiché** doit être le total.
