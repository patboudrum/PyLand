# Indice 1

Demander à un dictionnaire une clé qui n'existe pas provoque une `KeyError`. Il faut donc vérifier que le nom est dans le carnet **avant** de lire son numéro.

# Indice 2

Le mot `in` répond à cette question : `if nom in contacts:`. Dans ce cas, le numéro est `contacts[nom]`. Ajoute un `else` pour l'autre cas. Aucune boucle n'est nécessaire.

# Indice 3

Un exemple proche, avec un autre sujet (le prix d'un article) :

```python
prix = {"pain": "1.20", "lait": "0.95"}
article = input("Quel article ? ")
if article in prix:
    print("Prix :", prix[article])
else:
    print("Nous n'en vendons pas")
```
