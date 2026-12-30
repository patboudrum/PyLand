Une boucle `for` peut parcourir un dictionnaire. Avec `items()`, elle donne à chaque tour **la clé et la valeur**, rangées dans deux variables séparées par une virgule :

```python
ages = {"Léa": 12, "Tom": 15}
for prenom, age in ages.items():
    print(f"{prenom} a {age} ans")
```

Ce programme affiche `Léa a 12 ans`, puis `Tom a 15 ans`. Tu choisis les noms des deux variables : la première reçoit toujours la clé, la seconde la valeur.

Sans `items()`, la boucle ne donne que les clés :

```python
for prenom in ages:
    print(prenom)
```

Pour travailler seulement avec les valeurs, utilise `values()`. Les fonctions que tu connais pour les listes marchent aussi : `sum(ages.values())` donne la somme des âges, `max(ages.values())` le plus grand, et `len(ages)` compte les paires.

## À toi de jouer

Le programme de départ contient un `panier` : pour chaque article, son prix. Écris la suite pour :

1. afficher chaque article avec son prix, un par ligne, avec une boucle ;
2. afficher ensuite le total du panier.

Il doit afficher :

```text
pain : 2
lait : 1
fromage : 6
Total : 9
```

Ton programme doit utiliser le dictionnaire, sans recopier les articles ni calculer le total à la main.
