# Indice 1

Trois morceaux s'emboîtent : une boucle `while True`, un `try` dans la boucle, et la question dans le `try`. On ne sort de la boucle que si la note est un nombre **et** qu'elle va de 0 à 20.

# Indice 2

Juste après la question, dans le `try`, un `if` vérifie que la note va de `0` à `20` : si oui, `break`. La ligne suivante, alignée avec le `if`, affiche `La note va de 0 à 20`. Le bloc `except ValueError:` est aligné avec `try:`, et son message est décalé dessous. `Note enregistrée` vient après la boucle, tout à gauche.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
while True:
    try:
        places = int(input("Combien de places ? "))
        if places >= 1 and places <= 6:
            break
        print("On peut réserver de 1 à 6 places")
    except ValueError:
        print("Écris le nombre de places en chiffres")
print("Réservation :", places)
```
