import sqlite3

connexion = sqlite3.connect("carnet.db")


def afficher_menu():
    print("1. Ajouter un contact")
    print("2. Chercher un contact")
    print("3. Afficher tous les contacts")
    print("4. Supprimer un contact")
    print("5. Quitter")


# Étape 1 : crée la table contacts (nom et telephone, du texte), si elle n'existe pas encore.
# Étape 2 : dans une boucle, affiche le menu et demande le choix. Prévois 5 et "Choix inconnu".
# Étape 3 : choix 1, demande le nom puis le téléphone, et range le contact dans la base.
# Étape 4 : choix 3, affiche les contacts par ordre alphabétique, ou "Le carnet est vide".
# Étape 5 : choix 2, demande un nom et affiche son numéro, ou "Contact introuvable".
# Étape 6 : choix 4, demande un nom et supprime ce contact, ou "Contact introuvable".
# Étape 7 : ferme le programme, relance-le : tes contacts sont-ils toujours là ?
