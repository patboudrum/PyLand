# Indice 1

Pour chacune des trois lignes, demande-toi : qui lance la fonction ? Cette ligne elle-même, tout de suite, ou bien une autre fonction, un peu plus tard ?

# Indice 2

- La première ligne doit lancer `accueillir`, et elle ne fait rien pour l'instant.
- La deuxième affiche `<function ...>` au lieu d'un nombre : on veut le **résultat** de `prix_total`.
- Pour la troisième, regarde dans `deux_fois` : c'est `action()` qui lance la fonction, deux fois. Il faut donc lui donner la fonction, et non son résultat.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
def aboyer():
    print("Ouaf !")

def age_humain():
    return 3 * 7

def trois_fois(action):
    action()
    action()
    action()

aboyer()
print("Âge :", age_humain())
trois_fois(aboyer)
```

Seule la dernière ligne donne une fonction sans la lancer.
