# Indice 1

La fonction essaie d'utiliser `score`, mais cette variable appartient au programme, pas à elle. Il faut lui **donner** le score à l'entrée, et **récupérer** le nouveau à la sortie.

# Indice 2

Trois lignes changent. Le `def` reçoit deux paramètres : `score, points`. La ligne de la fonction devient un `return` suivi du calcul. Et l'appel, qui donne maintenant deux valeurs, est rangé dans une variable : `score = ajouter_points(...)`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
def depenser(argent, prix):
    return argent - prix


argent = 50
argent = depenser(argent, 20)
print(argent)
```
