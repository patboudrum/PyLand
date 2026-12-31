contacts = {}  # pour chaque nom, son numéro de téléphone (du texte)


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Quitter")


# Étape 1 : dans une boucle, affiche le menu et demande le choix.
# Étape 2 : choix 4, affiche "Au revoir" et sors de la boucle.
# Étape 3 : choix 1, demande le nom puis le téléphone, et range le contact.
# Étape 4 : choix 3, affiche les contacts, un par ligne, ou "Le carnet est vide".
# Étape 5 : choix 2, demande un nom et affiche son numéro, ou "Contact introuvable".
# Étape 6 : pour tout autre choix, affiche "Choix inconnu".
