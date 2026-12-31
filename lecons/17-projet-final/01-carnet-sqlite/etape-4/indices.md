# Indice 1

Avant de supprimer, il faut savoir si le contact existe, pour choisir le bon message. Tu as déjà écrit cette recherche à l'étape 3 : peux-tu la réutiliser ?

# Indice 2

Cherche d'abord le contact, comme au choix `2`. S'il existe : `DELETE FROM contacts WHERE nom = ?`, avec `[nom]`, puis `connexion.commit()` et le message. Sans `WHERE`, tout le carnet serait vidé !

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
def retirer(connexion):
    nom = input("Article ? ")
    phrase = "SELECT prix FROM articles WHERE nom = ?"
    ligne = connexion.execute(phrase, [nom]).fetchone()
    if ligne is None:
        print("Article inconnu")
    else:
        connexion.execute("DELETE FROM articles WHERE nom = ?", [nom])
        connexion.commit()
        print("Article retiré")
```
