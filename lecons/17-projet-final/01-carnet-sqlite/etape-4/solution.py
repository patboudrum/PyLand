import sqlite3

connexion = sqlite3.connect("carnet.db")
connexion.execute("CREATE TABLE IF NOT EXISTS contacts (nom TEXT, telephone TEXT)")


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Supprimer un contact")
    print("5. Quitter")


def telephone_de(connexion, nom):
    phrase = "SELECT telephone FROM contacts WHERE nom = ?"
    ligne = connexion.execute(phrase, [nom]).fetchone()
    if ligne is None:
        return None
    return ligne[0]


def ajouter(connexion):
    nom = input("Nom ? ")
    telephone = input("Téléphone ? ")
    # On retire l'ancien numéro, s'il y en a un, avant de ranger le nouveau.
    connexion.execute("DELETE FROM contacts WHERE nom = ?", [nom])
    connexion.execute("INSERT INTO contacts VALUES (?, ?)", [nom, telephone])
    connexion.commit()


def chercher(connexion):
    nom = input("Nom ? ")
    telephone = telephone_de(connexion, nom)
    if telephone is None:
        print("Contact introuvable")
    else:
        print(telephone)


def afficher(connexion):
    phrase = "SELECT nom, telephone FROM contacts ORDER BY nom"
    contacts = connexion.execute(phrase).fetchall()
    if len(contacts) == 0:
        print("Le carnet est vide")
    for nom, telephone in contacts:
        print(nom, ":", telephone)


def supprimer(connexion):
    nom = input("Nom ? ")
    if telephone_de(connexion, nom) is None:
        print("Contact introuvable")
    else:
        connexion.execute("DELETE FROM contacts WHERE nom = ?", [nom])
        connexion.commit()
        print("Contact supprimé")


while True:
    afficher_menu()
    choix = input("Ton choix ? ")
    if choix == "1":
        ajouter(connexion)
    elif choix == "2":
        chercher(connexion)
    elif choix == "3":
        afficher(connexion)
    elif choix == "4":
        supprimer(connexion)
    elif choix == "5":
        print("Au revoir")
        break
    else:
        print("Choix inconnu")

connexion.close()
