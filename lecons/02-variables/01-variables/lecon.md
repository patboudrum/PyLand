Une **variable** sert à garder une valeur en mémoire pour la réutiliser plus tard. On lui donne un nom, puis on range une valeur dedans avec le signe `=` :

```python
ville = "Paris"
print(ville)
```

Ce programme affiche `Paris`. Ici, `=` ne veut pas dire « est égal à » : il veut dire « range la valeur de droite dans la variable de gauche ».

Fais bien la différence entre `print(ville)`, qui affiche **le contenu** de la variable, et `print("ville")`, qui afficherait seulement le mot `ville`.

Une variable peut changer de valeur :

```python
ville = "Paris"
ville = "Lyon"
print(ville)
```

Ce programme affiche `Lyon`.

Pour les noms : des lettres, des chiffres et `_`, sans espace, et jamais de chiffre au début. Les majuscules comptent : `ville` et `Ville` sont deux variables différentes. Enfin, une variable doit être créée **avant** d'être utilisée.

## À toi de jouer

Écris un programme qui :

1. crée une variable `ville` qui contient `"Paris"`, puis l'affiche ;
2. change la valeur de `ville` pour `"Lyon"`, puis l'affiche de nouveau.

Il doit afficher :

```text
Paris
Lyon
```
