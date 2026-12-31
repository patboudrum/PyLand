# Tirelire : 1 € la semaine 1, 2 € la semaine 2...
# Pour 4 semaines, le total devrait être 10.
# Une erreur a été glissée exprès : à toi de la trouver !
duree = int(input("Combien de semaines ? "))

for semaine in range(1, duree + 1):
    total = 0
    total = total + semaine

print("Dans la tirelire :", total, "€")
