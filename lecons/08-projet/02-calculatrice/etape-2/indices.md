# Indice 1

L'opération n'est pas un nombre : garde la réponse en texte, sans `float`. Le programme doit ensuite choisir **un** calcul parmi quatre. Quel outil permet de gérer plusieurs cas ?

# Indice 2

Compare la réponse à un texte, entre guillemets : `if operation == "+":`. Continue avec un `elif` pour chaque autre opération. L'affichage de la somme écrit à l'étape 1 doit entrer dans le premier cas, sinon il apparaîtra à chaque fois.

# Indice 3

Un exemple proche, avec un autre sujet (convertir une température) :

```python
degres = float(input("Température ? "))
sens = input("Vers F ou vers C ? ")
if sens == "F":
    print("Résultat :", degres * 1.8 + 32)
elif sens == "C":
    print("Résultat :", (degres - 32) / 1.8)
```
