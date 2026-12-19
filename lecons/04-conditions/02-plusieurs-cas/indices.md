# Indice 1

Il y a plus de deux cas : un simple `if` / `else` ne suffit pas. Commence par écarter les notes impossibles, puis teste les mentions de la plus haute à la plus basse.

# Indice 2

`elif` signifie « sinon si » : on en met autant qu'on veut entre le `if` et le `else`. Pour dire « l'une ou l'autre », on écrit `or` : `note < 0 or note > 20`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
points = int(input("Points : "))
if points < 0 or points > 100:
    print("Impossible")
elif points >= 50:
    print("Gagné")
else:
    print("Perdu")
```
