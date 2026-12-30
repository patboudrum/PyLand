Python sait faire beaucoup plus que ce que tu as vu, mais il range ces outils dans des **modules**. Pour se servir d'un module, on l'**importe**, tout en haut du programme :

```python
import random

nombre = random.randint(1, 10)
print(nombre)
```

Le module `random` s'occupe du **hasard**. `random.randint(1, 10)` tire un nombre entier entre `1` et `10`, les deux compris. Exécute le programme plusieurs fois : le nombre change !

Remarque le point : `random.randint` veut dire « l'outil `randint` du module `random` ».

Un autre outil du même module choisit un élément dans une liste :

```python
couleurs = ["rouge", "vert", "bleu"]
print(random.choice(couleurs))
```

Deux pièges à connaître :

- sans la ligne `import random`, Python ne connaît pas `random` et s'arrête ;
- n'enregistre jamais ton programme sous le nom `random.py` : Python prendrait ton fichier pour le module.

## À toi de jouer

Le programme de départ contient une liste de `prenoms`. Complète-le pour :

1. importer le module `random` ;
2. lancer un dé : tirer un nombre de `1` à `6` avec `random.randint`, et l'afficher ;
3. tirer au sort un prénom de la liste avec `random.choice`, et l'afficher.

Par exemple, il peut afficher :

```text
4
Zoé
```

PyLand choisira lui-même ce que donne le hasard pendant la vérification, pour contrôler que tu affiches bien ce qui est tiré.
