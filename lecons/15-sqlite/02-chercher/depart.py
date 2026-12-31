import sqlite3

annee_minimum = int(input("Depuis quelle année ? "))
connexion = sqlite3.connect("films.db")

# 1. Cherche les films de cette année ou plus récents, du plus ancien au plus récent.
# 2. Affiche-les, un par ligne, ou "Aucun film" s'il n'y en a pas.

connexion.close()
