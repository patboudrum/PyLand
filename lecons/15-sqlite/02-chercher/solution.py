import sqlite3

annee_minimum = int(input("Depuis quelle année ? "))
connexion = sqlite3.connect("films.db")

phrase = "SELECT titre, annee FROM films WHERE annee >= ? ORDER BY annee"
films = connexion.execute(phrase, [annee_minimum]).fetchall()

if len(films) == 0:
    print("Aucun film")
for titre, annee in films:
    print(titre, ":", annee)

connexion.close()
