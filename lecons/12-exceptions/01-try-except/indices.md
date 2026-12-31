# Indice 1

Deux lignes peuvent provoquer une erreur : celle qui transforme la réponse en nombre, et celle qui divise. Ce sont elles qu'il faut **essayer**. La dernière ligne, elle, doit s'exécuter dans tous les cas.

# Indice 2

Écris `try:` au-dessus des deux lignes, et décale-les de 4 espaces. En dessous, sans décalage, ajoute `except ValueError:` avec son message décalé, puis `except ZeroDivisionError:` avec le sien. `print("À bientôt !")` reste tout à gauche, après les deux `except`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
notes = [12, 15, 9]
try:
    position = int(input("Quelle note (0, 1 ou 2) ? "))
    print(notes[position])
except ValueError:
    print("Écris la position en chiffres")
except IndexError:
    print("Il n'y a pas de note à cette position")
print("Fini")
```
