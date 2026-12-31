# Indice 1

Commence par la boucle : `while True:`, puis dedans l'appel `afficher_menu()` et la question. Un seul `if` / `elif` / `else` trie les choix, et `break` sort de la boucle pour le choix `4`. Vérifie que cela marche avant d'écrire le reste.

# Indice 2

`contacts` est un dictionnaire : la clé est le nom, la valeur est le téléphone.

- Ajouter : `contacts[nom] = telephone`.
- Chercher : `if nom in contacts:` puis `contacts[nom]`, avec un `else`.
- Afficher : une boucle sur `contacts.items()`. Le carnet est vide si `len(contacts) == 0`.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
stock = {}
while True:
    action = input("a : ajouter, v : voir, q : quitter ? ")
    if action == "a":
        article = input("Article ? ")
        prix = input("Prix ? ")
        stock[article] = prix
    elif action == "v":
        for article, prix in stock.items():
            print(article, ":", prix)
    elif action == "q":
        print("Fermeture")
        break
    else:
        print("Je ne connais pas cette action")
```
