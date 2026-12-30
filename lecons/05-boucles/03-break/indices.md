# Indice 1

La boucle tourne sans fin, et c'est la réponse de l'utilisateur qui décide d'en sortir. Dans la boucle, il y a donc trois choses, dans l'ordre : la question, la vérification, le message d'erreur.

# Indice 2

Commence par `while True:`. Décalé de 4 espaces : l'`input`, puis un `if` qui compare la réponse à `"python"` avec `==`. Dans ce `if`, décalé de 4 espaces de plus, un simple `break`. Le `print` de `Accès autorisé` se place après la boucle, sans décalage.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
while True:
    age = int(input("Quel âge as-tu ? "))
    if age >= 0:
        break
    print("Un âge ne peut pas être négatif")
print("Merci")
```
