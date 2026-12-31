while True:
    try:
        note = int(input("Quelle note ? "))
        if note >= 0 and note <= 20:
            break
        print("La note va de 0 à 20")
    except ValueError:
        print("Ce n'est pas un nombre")

print("Note enregistrée :", note)
