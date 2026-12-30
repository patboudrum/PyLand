Un dictionnaire décrit bien **une** chose : une personne, un film, un joueur. Pour en ranger **plusieurs**, on met les dictionnaires dans une liste :

```python
films = [
    {"titre": "Totoro", "annee": 1988},
    {"titre": "Ponyo", "annee": 2008},
]
print(films[0]["titre"])
```

Ce programme affiche `Totoro` : `films[0]` est le premier dictionnaire de la liste, et `["titre"]` y prend le titre.

Avec une boucle, on reçoit un dictionnaire à chaque tour :

```python
for film in films:
    if film["annee"] > 2000:
        print(film["titre"])
```

Ce programme affiche seulement `Ponyo`.

Et pour ajouter un film, `append` fonctionne comme d'habitude :

```python
films.append({"titre": "Mononoké", "annee": 1997})
```

C'est ainsi que beaucoup de vrais programmes rangent leurs données : une liste de fiches, qui ont toutes les mêmes clés.

## À toi de jouer

Le programme de départ contient une liste de `joueurs`. Écris la suite pour :

1. ajouter un joueur : son `nom` est `"Max"` et son `score` est `10` ;
2. afficher le nom et le score des joueurs qui ont **au moins 10** points.

Il doit afficher :

```text
Léa : 12
Zoé : 15
Max : 10
```
