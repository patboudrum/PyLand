# Indice 1

On ne sait pas combien de calculs l'utilisateur voudra faire : c'est un travail pour `while`. **Tout** ce que tu as écrit jusqu'ici doit être répété, y compris les questions.

# Indice 2

Place `while True:` tout en haut, puis décale tout le reste de 4 espaces. À la fin de la boucle, pose la nouvelle question : si la réponse est `"fin"`, un `break` fait sortir de la boucle. Cette question doit être au même niveau que le premier `if`, et non dans le `else`.

# Indice 3

Un exemple proche, avec un autre sujet (des tables de multiplication) :

```python
while True:
    nombre = int(input("Quelle table ? "))
    for i in range(1, 11):
        print(nombre * i)
    suite = input("Une autre table (oui ou stop) ? ")
    if suite == "stop":
        break
print("À bientôt")
```
