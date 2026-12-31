contacts = {}  # pour chaque nom, son numéro de téléphone (du texte)


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Quitter")


def ajouter(contacts):
    nom = input("Nom ? ")
    telephone = input("Téléphone ? ")
    contacts[nom] = telephone


def chercher(contacts):
    nom = input("Nom ? ")
    if nom in contacts:
        print(contacts[nom])
    else:
        print("Contact introuvable")


def afficher(contacts):
    if len(contacts) == 0:
        print("Le carnet est vide")
    for nom, telephone in contacts.items():
        print(nom, ":", telephone)


while True:
    afficher_menu()
    choix = input("Ton choix ? ")
    if choix == "1":
        ajouter(contacts)
    elif choix == "2":
        chercher(contacts)
    elif choix == "3":
        afficher(contacts)
    elif choix == "4":
        print("Au revoir")
        break
    else:
        print("Choix inconnu")
