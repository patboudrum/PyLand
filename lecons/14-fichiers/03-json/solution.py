import json

try:
    with open("contacts.json", encoding="utf-8") as fichier:
        contacts = json.load(fichier)
except FileNotFoundError:
    contacts = {}

nom = input("Nom ? ")
telephone = input("Téléphone ? ")
contacts[nom] = telephone

with open("contacts.json", "w", encoding="utf-8") as fichier:
    json.dump(contacts, fichier)

print("Nombre de contacts :", len(contacts))
