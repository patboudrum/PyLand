import sqlite3

connexion = sqlite3.connect("carnet.db")


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Supprimer un contact")
    print("5. Quitter")


# Écris ton carnet ici, une étape à la fois.
