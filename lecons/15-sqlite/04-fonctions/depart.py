import sqlite3


def ajouter(connexion, nom, points):
    pass  # remplace cette ligne


def classement(connexion):
    return []  # remplace cette ligne


def record(connexion):
    return 0  # remplace cette ligne


connexion = sqlite3.connect("scores.db")
connexion.execute("CREATE TABLE IF NOT EXISTS scores (nom TEXT, points INTEGER)")

joueur = input("Nom ? ")
total = int(input("Points ? "))
ajouter(connexion, joueur, total)

for nom, points in classement(connexion):
    print(nom, ":", points)
print("Record :", record(connexion))

connexion.close()
