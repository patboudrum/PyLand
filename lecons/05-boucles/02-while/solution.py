total = 0
nombre = int(input("Entre un nombre (zéro pour terminer) : "))

while nombre != 0:
    total = total + nombre
    nombre = int(input("Entre un nombre (zéro pour terminer) : "))

print("Le total est", total)
