phrase = input("Cher journal : ")

with open("journal.txt", "a", encoding="utf-8") as fichier:
    fichier.write(phrase + "\n")

with open("journal.txt", encoding="utf-8") as fichier:
    print(fichier.read())
