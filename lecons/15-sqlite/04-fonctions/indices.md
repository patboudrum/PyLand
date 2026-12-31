# Indice 1

Écris une fonction à la fois, et exécute après chacune. `ajouter` agit sur la base et ne renvoie rien. Les deux autres posent une question à la base et renvoient la réponse avec `return`.

# Indice 2

- `ajouter` : un `INSERT INTO scores VALUES (?, ?)` avec `[nom, points]`, puis `connexion.commit()`.
- `classement` : un `SELECT nom, points` rangé avec `ORDER BY points DESC`, puis `.fetchall()`, le tout renvoyé.
- `record` : la même recherche, mais seulement avec `points`, puis `.fetchone()`. Si le résultat est `None`, renvoie `0` ; sinon, renvoie `ligne[0]`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
import sqlite3

def ajouter_livre(connexion, titre, pages):
    connexion.execute("INSERT INTO livres VALUES (?, ?)", [titre, pages])
    connexion.commit()

def plus_court(connexion):
    ligne = connexion.execute("SELECT titre FROM livres ORDER BY pages").fetchone()
    if ligne is None:
        return "aucun livre"
    return ligne[0]

connexion = sqlite3.connect("livres.db")
connexion.execute("CREATE TABLE IF NOT EXISTS livres (titre TEXT, pages INTEGER)")
ajouter_livre(connexion, "Le Petit Prince", 96)
print(plus_court(connexion))
connexion.close()
```
