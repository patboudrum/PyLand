import sqlite3

titre = input("Titre du film ? ")
annee = int(input("Année ? "))

# 1. Ouvre films.db, et crée la table films si elle n'existe pas.
# 2. Ajoute le film.
# 3. Enregistre les changements, puis ferme la base.

print("Film enregistré")
