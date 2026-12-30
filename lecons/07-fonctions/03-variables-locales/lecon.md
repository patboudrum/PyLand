Une variable créée **dans** une fonction n'existe que dans cette fonction. Elle disparaît quand la fonction se termine :

```python
def preparer():
    message = "Prêt !"
    print(message)

preparer()
```

Si tu ajoutais `print(message)` tout à la fin, sans décalage, Python répondrait par une `NameError` : en dehors de la fonction, `message` n'existe pas. On dit que c'est une variable **locale**.

Même avec un nom identique, une variable du programme et une variable de la fonction sont donc **deux variables différentes**. C'est pratique : une fonction ne peut pas abîmer tes variables par accident. Mais cela veut dire qu'elle ne peut pas les changer directement non plus.

Pour échanger avec une fonction, il y a deux portes :

- l'**entrée** : les paramètres, pour lui donner une valeur ;
- la **sortie** : `return`, pour récupérer le résultat, qu'on range dans une variable.

```python
def doubler(vies):
    return vies * 2

vies = 3
vies = doubler(vies)
print(vies)
```

Ce programme affiche `6`.

## À toi de jouer

Le programme de départ devrait ajouter 5 points au score et afficher `15`, mais il plante. Exécute-le et lis l'erreur, puis corrige-le :

1. la fonction `ajouter_points` reçoit **deux** paramètres, le score et les points, et **renvoie** le nouveau score ;
2. le programme range ce résultat dans `score`, puis l'affiche.
