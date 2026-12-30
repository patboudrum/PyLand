# Indice 1

Cinq petites étapes, dans l'ordre de la consigne. Exécute ton programme après chacune, avec un `print(notes)` provisoire pour voir ce que devient la liste.

# Indice 2

La première note est `notes[0]` : on la remplace avec `=`. Pour retirer, `notes.remove(...)` ; pour trier, `notes.sort()` tout seul sur sa ligne. La moyenne, c'est `sum(notes)` divisé par `len(notes)`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
tailles = [150, 90, 170]
tailles[1] = 160
tailles.remove(150)
tailles.sort()
print(tailles)
print(min(tailles))
print(sum(tailles) / len(tailles))
```
