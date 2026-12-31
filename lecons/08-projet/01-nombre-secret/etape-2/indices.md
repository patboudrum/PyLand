# Indice 1

On ne sait pas combien de propositions il faudra : c'est un travail pour `while`. Qu'est-ce qui doit être répété ? La question, **et** la réponse du programme.

# Indice 2

Le plus simple : place `while True:` après la ligne `secret = 7`, puis décale tout le reste de 4 espaces. Il reste à sortir de la boucle quand le nombre est trouvé : ajoute `break` juste après l'affichage de `Bravo`, au même niveau que ce `print`.

# Indice 3

Un exemple proche, avec un autre sujet (un mot de passe à deviner) :

```python
while True:
    essai = input("Mot de passe : ")
    if essai == "soleil":
        print("Accès autorisé")
        break
    else:
        print("Faux, recommence")
```
