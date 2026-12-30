Le module `math` contient des outils de calcul :

```python
import math

print(math.sqrt(16))
print(math.ceil(3.2))
print(math.pi)
```

- `math.sqrt(16)` donne la racine carrée : `4.0` ;
- `math.ceil(3.2)` arrondit à l'entier **au-dessus** : `4` ;
- `math.pi` est le nombre pi. Pas de parenthèses : c'est une valeur, pas une fonction.

`math.ceil` est utile dès qu'on ne peut pas acheter un morceau. Pour asseoir 13 personnes à des tables de 6, `13 / 6` donne `2.16...`, il faut donc `math.ceil(13 / 6)`, c'est-à-dire `3` tables.

## Les dates

Le module `datetime` s'occupe des dates. On n'a besoin que d'un de ses outils, `date`. On peut l'importer tout seul :

```python
from datetime import date

noel = date(2027, 12, 25)
print(date.today())
```

L'ordre est toujours **année, mois, jour**. Importé de cette façon, `date` s'utilise sans écrire `datetime.` devant. `date.today()` donne la date d'aujourd'hui.

On peut soustraire deux dates. Le résultat est une durée, et `.days` donne son nombre de jours :

```python
debut = date(2027, 3, 1)
fin = date(2027, 3, 11)
duree = fin - debut
print(duree.days)
```

Ce programme affiche `10`.

## À toi de jouer

Tu prépares des travaux pendant les vacances. Le programme de départ demande la surface à peindre. Complète-le :

1. un pot de peinture couvre `10` m² : calcule avec `math.ceil` combien de pots **entiers** il faut acheter, et affiche ce nombre ;
2. les vacances vont du `20 décembre 2026` au `3 janvier 2027` : crée les deux dates, puis affiche le nombre de jours qui les séparent.

Par exemple, pour une surface de `47`, il affiche `5` puis `14`.
