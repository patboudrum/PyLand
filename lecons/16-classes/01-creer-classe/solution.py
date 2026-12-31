class Livre:
    def __init__(self, titre, pages):
        self.titre = titre
        self.pages = pages


premier = Livre("Matilda", 240)
second = Livre("Momo", 320)

print(f"{premier.titre} : {premier.pages} pages")
print(f"{second.titre} : {second.pages} pages")
