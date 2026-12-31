contacts = {}  # pour chaque nom, son numéro de téléphone (du texte)


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Quitter")


while True:
    afficher_menu()
    choix = input("Ton choix ? ")
    if choix == "4":
        print("Au revoir")
        break
    else:
        print("Choix inconnu")
