import sqlite3

article = input("Article vendu ? ")
connexion = sqlite3.connect("stock.db")

connexion.execute("UPDATE stock SET quantite = quantite - 1 WHERE nom = ?", [article])
connexion.execute("DELETE FROM stock WHERE quantite = 0")
connexion.commit()

for nom, quantite in connexion.execute("SELECT nom, quantite FROM stock"):
    print(nom, ":", quantite)

connexion.close()
