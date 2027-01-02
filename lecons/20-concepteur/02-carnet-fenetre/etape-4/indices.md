# Indice 1

Avant de supprimer, il faut savoir si le contact existe, pour choisir le bon message. C'est la recherche de l'étape 3. Et après la suppression, la liste doit changer, comme après un ajout.

# Indice 2

Cherche d'abord le contact, comme pour `Chercher`. S'il existe : `DELETE FROM contacts WHERE nom = ?`, avec `[nom]`, puis `connexion.commit()`, le message, et la fonction qui affiche la liste. Sans `WHERE`, tout le carnet serait vidé !

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
def clic_retirer():
    nom = champ_article.get()
    phrase = "SELECT prix FROM articles WHERE nom = ?"
    ligne = connexion.execute(phrase, [nom]).fetchone()
    if ligne is None:
        info.configure(text="Article inconnu")
    else:
        connexion.execute("DELETE FROM articles WHERE nom = ?", [nom])
        connexion.commit()
        info.configure(text="Article retiré")
        montrer_stock()
```
