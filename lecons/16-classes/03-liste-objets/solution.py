class Article:
    def __init__(self, nom, prix, quantite):
        self.nom = nom
        self.prix = prix
        self.quantite = quantite

    def total(self):
        return self.prix * self.quantite


panier = [
    Article("Lait", 1, 4),
    Article("Fromage", 5, 2),
]

panier.append(Article("Pain", 2, 3))

somme = 0
for article in panier:
    print(f"{article.nom} : {article.total()}")
    somme = somme + article.total()
print("Total :", somme)
