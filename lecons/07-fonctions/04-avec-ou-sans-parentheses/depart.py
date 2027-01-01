def accueillir():
    print("Bienvenue au spectacle !")


def prix_total():
    return 4 * 5


def applaudir():
    print("Clap clap !")


def deux_fois(action):
    action()
    action()


# Corrige seulement les trois lignes ci-dessous.
accueillir
print("Prix des places :", prix_total)
deux_fois(applaudir())
