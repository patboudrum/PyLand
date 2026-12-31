# Indice 1

Il faut ouvrir le fichier deux fois : une première pour ajouter la phrase, une seconde pour tout relire. Quel mode ajoute sans effacer ?

# Indice 2

Premier bloc : `with open("journal.txt", "a", encoding="utf-8") as fichier:`, puis `fichier.write(...)` avec la phrase **et** `"\n"`. Second bloc, aligné tout à gauche : la même ouverture, mais sans mode, puis `print(fichier.read())`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
film = input("Quel film as-tu vu ? ")
with open("films.txt", "a", encoding="utf-8") as fichier:
    fichier.write(f"Vu : {film}\n")
with open("films.txt", encoding="utf-8") as fichier:
    for ligne in fichier:
        print(ligne.strip())
```
