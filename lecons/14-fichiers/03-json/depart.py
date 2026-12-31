import json

# 1. Remplace cette ligne : charge les contacts de contacts.json,
#    ou pars d'un dictionnaire vide si le fichier n'existe pas encore.
contacts = {}

nom = input("Nom ? ")
telephone = input("Téléphone ? ")
contacts[nom] = telephone

# 2. Enregistre tous les contacts dans contacts.json.

print("Nombre de contacts :", len(contacts))
