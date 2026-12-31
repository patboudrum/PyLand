nombre = 0

with open("courses.txt", encoding="utf-8") as fichier:
    for ligne in fichier:
        print(ligne.strip())
        nombre = nombre + 1

print("Articles :", nombre)
