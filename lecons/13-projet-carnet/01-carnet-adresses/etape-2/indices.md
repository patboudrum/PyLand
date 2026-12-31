# Indice 1

`contacts` est un dictionnaire : la clé est le nom, la valeur est le téléphone. Les nouveaux choix entrent dans le même `if` / `elif` / `else` que le choix `4`. Écris d'abord le choix `1`, exécute, puis le choix `3`.

# Indice 2

- Ajouter : `contacts[nom] = telephone`. Si le nom existe déjà, Python remplace tout seul l'ancienne valeur.
- Afficher : une boucle `for` sur `contacts.items()`, qui donne à chaque tour le nom et le téléphone.
- Le carnet est vide si `len(contacts) == 0`. Vérifie-le avant la boucle `for`, pas dedans.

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
        if len(stock) == 0:
            print("Rien en stock")
        for article, prix in stock.items():
            print(article, "coûte", prix)
    elif action == "q":
        break
```
