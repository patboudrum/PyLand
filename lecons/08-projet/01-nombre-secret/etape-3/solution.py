secret = 7
essais = 0

while True:
    proposition = int(input("Quel est le nombre secret ? "))
    essais = essais + 1
    if proposition < secret:
        print("Trop petit")
    elif proposition > secret:
        print("Trop grand")
    else:
        print("Bravo ! Tu as trouvé en", essais, "essais.")
        break
