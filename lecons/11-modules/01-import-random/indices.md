# Indice 1

La première ligne du programme importe le module. Ensuite, chaque outil s'écrit avec le nom du module, un point, puis le nom de l'outil. Range chaque tirage dans une variable, puis affiche-la.

# Indice 2

Pour le dé, `random.randint(...)` reçoit le plus petit nombre possible, puis le plus grand. Pour le prénom, `random.choice(...)` reçoit la liste entière : `prenoms`, sans guillemets.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import random

plats = ["pizza", "soupe", "salade"]
table = random.randint(1, 20)
print(table)
plat = random.choice(plats)
print(plat)
```
