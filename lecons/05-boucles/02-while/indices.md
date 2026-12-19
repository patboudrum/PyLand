# Indice 1

Le programme ne sait pas combien de nombres l'utilisateur va taper : c'est un travail pour `while`. La condition de la boucle doit dire « le nombre n'est pas 0 », et il faut redemander un nombre à **chaque tour**, sinon la boucle ne s'arrête jamais.

# Indice 2

Écris `while nombre != 0:` puis, décalées de 4 espaces, deux lignes : une qui ajoute `nombre` à `total` (`total = total + nombre`), une qui redemande un nombre avec `input` (en le rangeant de nouveau dans `nombre`). Le `print` du total se place après la boucle, sans décalage.

# Indice 3

Un exemple proche, avec un autre sujet : compter des mots jusqu'à ce que l'utilisateur écrive `fin`.

```python
mot = input("Écris un mot (fin pour arrêter) : ")
compte = 0
while mot != "fin":
    compte = compte + 1
    mot = input("Écris un mot (fin pour arrêter) : ")
print(compte, "mots")
```
