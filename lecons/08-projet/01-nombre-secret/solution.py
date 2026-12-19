secret = 7
essais = 1
proposition = int(input("Quel est le nombre secret ? "))

while proposition != secret:
    if proposition < secret:
        print("Trop petit")
    else:
        print("Trop grand")
    essais = essais + 1
    proposition = int(input("Quel est le nombre secret ? "))

print("Bravo ! Tu as trouvé en", essais, "essais.")
