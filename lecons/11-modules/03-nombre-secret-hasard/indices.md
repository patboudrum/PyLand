# Indice 1

Commence par le hasard : importe `random`, tire le secret et affiche-le pour vérifier que cela marche. Ensuite, écris le jeu comme si le secret était connu : une boucle `while`, un `if` / `else`, et une variable `essais` qui compte.

# Indice 2

`secret = random.randint(1, 100)` se place avant la boucle. Demande une première proposition avec `int(input(...))` et mets `essais` à 1. La boucle tourne tant que la proposition est différente du secret (`!=`). À l'intérieur : la réponse, un essai de plus, puis une **nouvelle** demande. `Bravo` vient après la boucle, sans décalage.

# Indice 3

Un exemple proche, avec un autre sujet (deviner la couleur choisie par l'ordinateur) :

```python
import random

couleur = random.choice(["rouge", "vert", "bleu"])
tours = 1
reponse = input("Quelle couleur ? ")
while reponse != couleur:
    print("Ce n'est pas ça.")
    tours = tours + 1
    reponse = input("Quelle couleur ? ")
print("Gagné en", tours, "tours")
```
