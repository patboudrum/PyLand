# Indice 1

Commence par la fonction qui affiche la liste, et vérifie que tu lis bien `Le carnet est vide` à l'ouverture. Écris ensuite celle du bouton. Quand le contact est rangé, comment la liste peut-elle se mettre à jour ? Tu as déjà une fonction qui sait le faire.

# Indice 2

- Un texte de la fenêtre peut avoir plusieurs lignes : `\n` veut dire « à la ligne ». Pars d'un texte vide, et ajoute une ligne par contact dans une boucle. À la fin, donne-le à la liste avec `.configure(text=...)`.
- Pour ajouter : lis les champs avec `.get()`, puis `DELETE FROM contacts WHERE nom = ?` et `INSERT INTO contacts VALUES (?, ?)`, comme dans ton carnet SQLite. N'oublie pas `connexion.commit()`.
- Vérifie le nom avant de toucher à la base : `if nom == "":`.

# Indice 3

Un exemple proche, avec un autre sujet (un stock de magasin) :

```python
def montrer_stock():
    phrase = "SELECT nom, prix FROM articles ORDER BY prix"
    texte = ""
    for nom, prix in connexion.execute(phrase).fetchall():
        texte = texte + f"{nom} coûte {prix}\n"
    if texte == "":
        texte = "Rien en stock"
    stock.configure(text=texte)


def clic_ranger():
    nom = champ_article.get()
    if nom == "":
        info.configure(text="Quel article ?")
    else:
        connexion.execute("INSERT INTO articles VALUES (?, ?)", [nom, champ_prix.get()])
        connexion.commit()
        info.configure(text="Article rangé")
        montrer_stock()
```

Et sous la zone du concepteur :

```python
montrer_stock()

fenetre.mainloop()
```
