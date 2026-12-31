# Tirelire : 1 € la semaine 1, 2 € la semaine 2...
duree = int(input("Combien de semaines ? "))

# total est créé une seule fois, avant la boucle :
# il n'est plus remis à zéro à chaque tour.
total = 0
for semaine in range(1, duree + 1):
    total = total + semaine

print("Dans la tirelire :", total, "€")
