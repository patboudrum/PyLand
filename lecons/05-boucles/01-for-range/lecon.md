Quand une action doit être répétée, on ne recopie pas la ligne dix fois : on utilise une **boucle**. La boucle `for` répète des lignes, une fois pour chaque valeur d'une série de nombres :

```python
for i in range(3):
    print("Bonjour")
```

Ce programme affiche `Bonjour` trois fois. `range(3)` fabrique la série `0, 1, 2` (elle **commence à 0**), et la variable `i` prend chacune de ces valeurs, l'une après l'autre. On peut s'en servir dans la boucle :

```python
for i in range(1, 4):
    print("Ligne", i)
```

`range(1, 4)` va de 1 jusqu'à 3 : le dernier nombre, 4, est **exclu**. Le programme affiche `Ligne 1`, `Ligne 2`, `Ligne 3`.

Comme pour `if`, la ligne du `for` se termine par `:` et les lignes à répéter sont décalées de 4 espaces. La première ligne qui n'est plus décalée n'est exécutée qu'une seule fois, après la boucle.

## À toi de jouer

Le programme de départ demande un nombre. Avec une boucle `for`, affiche la **table de multiplication** de ce nombre, de 1 à 10, avec une ligne par calcul. Par exemple pour 7 :

```
7 x 1 = 7
7 x 2 = 14
...
7 x 10 = 70
```

Attention : le 10 doit être affiché lui aussi. PyLand essaiera plusieurs nombres, pas seulement le 7.
