class Compte:
    def __init__(self, nom):
        self.nom = nom
        self.solde = 0

    def deposer(self, montant):
        pass  # remplace cette ligne

    def retirer(self, montant):
        pass  # remplace cette ligne


compte = Compte("Léa")
compte.deposer(50)

if compte.retirer(80):
    print("Retrait accepté")
else:
    print("Retrait refusé")

print("Solde :", compte.solde)
