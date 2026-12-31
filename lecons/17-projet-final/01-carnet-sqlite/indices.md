# Indice 1

Reprends la forme de ton premier carnet : `while True:`, le menu, la question, puis un seul `if` / `elif` / `else`. Seul l'intérieur des actions change : le dictionnaire est remplacé par des phrases SQL. Crée la table une seule fois, avant la boucle, et ferme la base après.

# Indice 2

- Ajouter : `INSERT INTO contacts VALUES (?, ?)`. Pour remplacer un ancien numéro, supprime d'abord la ligne de ce nom avec `DELETE FROM contacts WHERE nom = ?` : s'il n'y en a pas, il ne se passe rien.
- Chercher : `SELECT telephone FROM contacts WHERE nom = ?`, puis `.fetchone()`. Le résultat est `None` si le contact n'existe pas ; sinon, le numéro est `ligne[0]`.
- Afficher : `SELECT nom, telephone FROM contacts ORDER BY nom`, puis `.fetchall()`. Le carnet est vide si cette liste l'est.
- Supprimer : cherche d'abord le contact, pour savoir s'il existe.
- Après chaque ajout et chaque suppression : `connexion.commit()`.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
import sqlite3

def prix_de(connexion, nom):
    phrase = "SELECT prix FROM articles WHERE nom = ?"
    return connexion.execute(phrase, [nom]).fetchone()

def changer(connexion):
    nom = input("Article ? ")
    prix = input("Prix ? ")
    connexion.execute("DELETE FROM articles WHERE nom = ?", [nom])
    connexion.execute("INSERT INTO articles VALUES (?, ?)", [nom, prix])
    connexion.commit()

def voir(connexion):
    nom = input("Article ? ")
    ligne = prix_de(connexion, nom)
    if ligne is None:
        print("Article inconnu")
    else:
        print(ligne[0])

connexion = sqlite3.connect("magasin.db")
connexion.execute("CREATE TABLE IF NOT EXISTS articles (nom TEXT, prix TEXT)")
while True:
    action = input("c : changer un prix, v : voir, q : quitter ? ")
    if action == "c":
        changer(connexion)
    elif action == "v":
        voir(connexion)
    elif action == "q":
        break
connexion.close()
```
