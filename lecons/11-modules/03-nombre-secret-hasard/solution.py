import random

secret = random.randint(1, 100)
essais = 1
proposition = int(input("Ton nombre, de 1 à 100 ? "))

while proposition != secret:
    if proposition < secret:
        print("Trop petit")
    else:
        print("Trop grand")
    essais = essais + 1
    proposition = int(input("Ton nombre, de 1 à 100 ? "))

print("Bravo ! Tu as trouvé en", essais, "essais.")
