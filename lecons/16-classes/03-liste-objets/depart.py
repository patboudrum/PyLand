class Article:
    def __init__(self, nom, prix, quantite):
        self.nom = nom
        self.prix = prix
        self.quantite = quantite

    def total(self):
        pass  # 1. remplace cette ligne


panier = [
    Article("Lait", 1, 4),
    Article("Fromage", 5, 2),
]

# 2. Ajoute au panier l'article Pain : prix 2, quantité 3.

# 3. Affiche le nom et le total de chaque article, puis le total du panier.
