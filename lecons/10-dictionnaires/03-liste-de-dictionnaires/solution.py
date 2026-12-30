joueurs = [
    {"nom": "Léa", "score": 12},
    {"nom": "Tom", "score": 7},
    {"nom": "Zoé", "score": 15},
]

joueurs.append({"nom": "Max", "score": 10})

for joueur in joueurs:
    if joueur["score"] >= 10:
        print(f"{joueur['nom']} : {joueur['score']}")
