# Indice 1

La boucle ne change pas : tu lui ajoutes deux `elif`. Dans l'ancien carnet, les contacts étaient dans un dictionnaire ; ici, ce sont des phrases SQL qui les rangent et les relisent. Si un contact disparaît quand tu relances, il manque l'enregistrement dans la base.

# Indice 2

- Créer : `CREATE TABLE IF NOT EXISTS contacts (nom TEXT, telephone TEXT)`, une seule fois, avant la boucle.
- Ajouter : `INSERT INTO contacts VALUES (?, ?)`, puis `connexion.commit()`. Pour remplacer un ancien numéro, supprime d'abord la ligne de ce nom avec `DELETE FROM contacts WHERE nom = ?` : s'il n'y en a pas, il ne se passe rien.
- Afficher : `SELECT nom, telephone FROM contacts ORDER BY nom`, puis `.fetchall()`. Le carnet est vide si cette liste l'est.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
def changer(connexion):
    nom = input("Article ? ")
    prix = input("Prix ? ")
    connexion.execute("DELETE FROM articles WHERE nom = ?", [nom])
    connexion.execute("INSERT INTO articles VALUES (?, ?)", [nom, prix])
    connexion.commit()

def tout_voir(connexion):
    phrase = "SELECT nom, prix FROM articles ORDER BY prix"
    articles = connexion.execute(phrase).fetchall()
    if len(articles) == 0:
        print("Rien en stock")
    for nom, prix in articles:
        print(nom, "coûte", prix)
```
