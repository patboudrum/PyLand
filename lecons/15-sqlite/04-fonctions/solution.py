import sqlite3


def ajouter(connexion, nom, points):
    connexion.execute("INSERT INTO scores VALUES (?, ?)", [nom, points])
    connexion.commit()


def classement(connexion):
    phrase = "SELECT nom, points FROM scores ORDER BY points DESC"
    return connexion.execute(phrase).fetchall()


def record(connexion):
    phrase = "SELECT points FROM scores ORDER BY points DESC"
    ligne = connexion.execute(phrase).fetchone()
    if ligne is None:
        return 0
    return ligne[0]


connexion = sqlite3.connect("scores.db")
connexion.execute("CREATE TABLE IF NOT EXISTS scores (nom TEXT, points INTEGER)")

joueur = input("Nom ? ")
total = int(input("Points ? "))
ajouter(connexion, joueur, total)

for nom, points in classement(connexion):
    print(nom, ":", points)
print("Record :", record(connexion))

connexion.close()
