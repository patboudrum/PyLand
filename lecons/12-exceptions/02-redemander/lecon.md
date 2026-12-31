Prévoir l'erreur, c'est bien. Laisser une deuxième chance, c'est mieux ! On place le `try` dans une boucle `while True`, et on n'en sort avec `break` que si la réponse convient :

```python
while True:
    try:
        age = int(input("Ton âge ? "))
        break
    except ValueError:
        print("Écris ton âge en chiffres")
print("Tu as", age, "ans")
```

Suis le chemin de Python :

- avec la réponse `douze`, `int` provoque une `ValueError`. Python saute aussitôt dans `except` : le `break` **n'est pas exécuté**, donc la boucle recommence ;
- avec la réponse `12`, il n'y a pas d'erreur : Python arrive au `break` et sort de la boucle.

Après la boucle, on est donc certain que `age` contient un nombre.

Parfois, la réponse est bien un nombre, mais il ne convient pas. Ce n'est pas une erreur pour Python : c'est à toi de le vérifier, avec un `if` :

```python
while True:
    try:
        mois = int(input("Numéro du mois ? "))
        if mois >= 1 and mois <= 12:
            break
        print("Un mois va de 1 à 12")
    except ValueError:
        print("Écris le mois en chiffres")
```

Tu retrouveras cette construction dans presque tous les programmes qui posent des questions.

## À toi de jouer

Écris un programme qui demande une note sur 20, et la redemande tant que la réponse ne convient pas :

- si la réponse n'est pas un nombre entier, il affiche `Ce n'est pas un nombre` et redemande ;
- si le nombre est plus petit que `0` ou plus grand que `20`, il affiche `La note va de 0 à 20` et redemande ;
- sinon, il sort de la boucle et affiche `Note enregistrée :` suivi de la note.

Avec les réponses `douze`, `25` puis `12`, il affiche :

```text
Quelle note ? douze
Ce n'est pas un nombre
Quelle note ? 25
La note va de 0 à 20
Quelle note ? 12
Note enregistrée : 12
```
