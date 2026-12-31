import sqlite3

connexion = sqlite3.connect("carnet.db")
connexion.execute("CREATE TABLE IF NOT EXISTS contacts (nom TEXT, telephone TEXT)")


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Supprimer un contact")
    print("5. Quitter")


def ajouter(connexion):
    nom = input("Nom ? ")
    telephone = input("Téléphone ? ")
    # On retire l'ancien numéro, s'il y en a un, avant de ranger le nouveau.
    connexion.execute("DELETE FROM contacts WHERE nom = ?", [nom])
    connexion.execute("INSERT INTO contacts VALUES (?, ?)", [nom, telephone])
    connexion.commit()


def afficher(connexion):
    phrase = "SELECT nom, telephone FROM contacts ORDER BY nom"
    contacts = connexion.execute(phrase).fetchall()
    if len(contacts) == 0:
        print("Le carnet est vide")
    for nom, telephone in contacts:
        print(nom, ":", telephone)


while True:
    afficher_menu()
    choix = input("Ton choix ? ")
    if choix == "1":
        ajouter(connexion)
    elif choix == "3":
        afficher(connexion)
    elif choix == "5":
        print("Au revoir")
        break
    else:
        print("Choix inconnu")

connexion.close()
