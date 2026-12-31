# Indice 1

`input` donne du texte. Pour comparer la réponse à `secret`, il faut d'abord la transformer en nombre. Ensuite, il y a trois cas possibles : quel outil permet d'en choisir un seul ?

# Indice 2

Range `int(input(...))` dans une variable. Puis écris un `if` avec `<`, un `elif` avec `>`, et un `else` pour le dernier cas : si le nombre n'est ni plus petit ni plus grand, c'est le bon.

# Indice 3

Un exemple proche, avec un autre sujet (la température d'un bain) :

```python
ideale = 37
mesure = int(input("Température du bain ? "))
if mesure < ideale:
    print("Trop froid")
elif mesure > ideale:
    print("Trop chaud")
else:
    print("Parfait")
```
