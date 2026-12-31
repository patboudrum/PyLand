bonbons = 20

try:
    amis = int(input("Combien d'amis ? "))
    print(bonbons // amis)
except ValueError:
    print("Ce n'est pas un nombre")
except ZeroDivisionError:
    print("Il faut au moins un ami")

print("À bientôt !")
