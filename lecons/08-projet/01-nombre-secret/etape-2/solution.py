secret = 7

while True:
    proposition = int(input("Quel est le nombre secret ? "))
    if proposition < secret:
        print("Trop petit")
    elif proposition > secret:
        print("Trop grand")
    else:
        print("Bravo !")
        break
