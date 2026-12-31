# Indice 1

La phrase SQL doit donner le téléphone d'une seule personne. Que renvoie la base quand personne ne porte ce nom ? C'est ce cas qu'il faut vérifier avant d'afficher.

# Indice 2

`SELECT telephone FROM contacts WHERE nom = ?`, avec `[nom]`, puis `.fetchone()`. Le résultat est `None` si le contact n'existe pas ; sinon, c'est une ligne, et le numéro est `ligne[0]`.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
def voir_prix(connexion):
    nom = input("Article ? ")
    phrase = "SELECT prix FROM articles WHERE nom = ?"
    ligne = connexion.execute(phrase, [nom]).fetchone()
    if ligne is None:
        print("Article inconnu")
    else:
        print(ligne[0])
```
