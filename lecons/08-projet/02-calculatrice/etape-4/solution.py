while True:
    nombre1 = float(input("Premier nombre ? "))
    nombre2 = float(input("Deuxième nombre ? "))
    operation = input("Opération (+, -, *, /) ? ")

    if operation == "+":
        print("Résultat :", nombre1 + nombre2)
    elif operation == "-":
        print("Résultat :", nombre1 - nombre2)
    elif operation == "*":
        print("Résultat :", nombre1 * nombre2)
    elif operation == "/":
        if nombre2 == 0:
            print("Division par zéro impossible")
        else:
            print("Résultat :", nombre1 / nombre2)
    else:
        print("Opération inconnue")

    suite = input("Entrée pour continuer, ou fin ? ")
    if suite == "fin":
        break

print("Au revoir")
