Une **liste** range plusieurs valeurs dans une seule variable. On l'écrit entre crochets, avec des virgules :

```python
couleurs = ["rouge", "vert", "bleu"]
```

Chaque élément a une position, appelée **indice**, qui **commence à 0** :

```python
print(couleurs[0])
print(couleurs[2])
```

Ce programme affiche `rouge` puis `bleu`. Le deuxième élément est donc `couleurs[1]`.

Quelques outils pour les listes :

- `couleurs.append("jaune")` ajoute un élément **à la fin** ;
- `len(couleurs)` donne le nombre d'éléments ;
- une boucle `for` peut parcourir la liste, sans `range` :

```python
for couleur in couleurs:
    print(couleur)
```

À chaque tour, la variable `couleur` prend l'élément suivant de la liste.

## À toi de jouer

Le programme de départ crée une liste `fruits`. Écris la suite pour, **dans cet ordre** :

1. ajouter `"kiwi"` à la fin de la liste ;
2. afficher le deuxième fruit ;
3. afficher tous les fruits, un par ligne, avec une boucle `for` ;
4. afficher le nombre de fruits.
