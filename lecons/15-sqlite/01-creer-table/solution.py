import sqlite3

titre = input("Titre du film ? ")
annee = int(input("Année ? "))

connexion = sqlite3.connect("films.db")
connexion.execute("CREATE TABLE IF NOT EXISTS films (titre TEXT, annee INTEGER)")
connexion.execute("INSERT INTO films VALUES (?, ?)", [titre, annee])
connexion.commit()
connexion.close()

print("Film enregistré")
