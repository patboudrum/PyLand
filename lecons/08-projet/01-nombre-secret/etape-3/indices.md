# Indice 1

Il te faut une variable qui retient le nombre de propositions. Quelle est sa valeur avant le début du jeu ? Et quand doit-elle augmenter ?

# Indice 2

Crée la variable **avant** la boucle, avec la valeur `0` : dans la boucle, elle reviendrait à zéro à chaque tour. Puis, juste après la question, ajoute `1`. Tu peux ensuite l'afficher dans le message de fin.

# Indice 3

Un exemple proche, avec un autre sujet (compter les articles d'une liste de courses) :

```python
nombre = 0
while True:
    article = input("Article (ou stop) ? ")
    if article == "stop":
        print("Tu as noté", nombre, "articles")
        break
    nombre = nombre + 1
```
