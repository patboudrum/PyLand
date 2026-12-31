import sqlite3

article = input("Article vendu ? ")
connexion = sqlite3.connect("stock.db")

# 1. Enlève 1 à la quantité de cet article.
# 2. Supprime les articles dont la quantité est 0.
# 3. Enregistre les changements.
# 4. Affiche le stock.

connexion.close()
