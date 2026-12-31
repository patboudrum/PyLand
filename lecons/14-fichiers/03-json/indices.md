# Indice 1

Deux morceaux à ajouter, de chaque côté du code qui existe déjà : charger au début, enregistrer à la fin. Commence par l'enregistrement, exécute, et regarde le fichier créé avec **Ouvrir le dossier**. Occupe-toi ensuite du chargement.

# Indice 2

Pour enregistrer : ouvre `contacts.json` avec le mode `"w"`, puis `json.dump(contacts, fichier)`. Pour charger : dans un `try:`, ouvre le fichier sans mode et écris `contacts = json.load(fichier)`. Puis `except FileNotFoundError:` avec `contacts = {}`.

# Indice 3

Un exemple proche, avec un autre sujet (une liste de tâches) :

```python
import json

try:
    with open("taches.json", encoding="utf-8") as fichier:
        taches = json.load(fichier)
except FileNotFoundError:
    taches = []

taches.append(input("Nouvelle tâche ? "))

with open("taches.json", "w", encoding="utf-8") as fichier:
    json.dump(taches, fichier)
print(taches)
```
