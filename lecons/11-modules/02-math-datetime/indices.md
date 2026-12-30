# Indice 1

Il faut deux lignes d'import en haut : une pour `math`, une pour `date`. Pour les pots, divise la surface par ce que couvre un pot, puis arrondis **au-dessus**. Pour les jours, soustrais la première date de la dernière.

# Indice 2

`math.ceil(...)` reçoit toute la division entre ses parenthèses. Une date s'écrit `date(année, mois, jour)`, avec le numéro du mois : décembre est le 12. La soustraction donne une durée : ajoute `.days` pour n'avoir que le nombre de jours.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import math
from datetime import date

oeufs = 20
boites = math.ceil(oeufs / 6)
print(boites)

semis = date(2027, 4, 28)
recolte = date(2027, 7, 2)
attente = recolte - semis
print(attente.days)
```
