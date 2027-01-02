# Indice 1

Tu as déjà écrit cette recherche dans ton carnet SQLite. Deux choses changent : le nom vient du champ au lieu de `input`, et la réponse va dans le texte des messages au lieu de `print`.

# Indice 2

`SELECT telephone FROM contacts WHERE nom = ?`, avec `[nom]`, puis `.fetchone()`. Le résultat est `None` si le contact n'existe pas ; sinon, le numéro est `ligne[0]`.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
def clic_prix():
    nom = champ_article.get()
    phrase = "SELECT prix FROM articles WHERE nom = ?"
    ligne = connexion.execute(phrase, [nom]).fetchone()
    if ligne is None:
        info.configure(text="Article inconnu")
    else:
        info.configure(text=f"{nom} coûte {ligne[0]}")
```
