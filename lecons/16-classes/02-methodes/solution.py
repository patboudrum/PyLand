class Compte:
    def __init__(self, nom):
        self.nom = nom
        self.solde = 0

    def deposer(self, montant):
        self.solde = self.solde + montant

    def retirer(self, montant):
        if montant > self.solde:
            return False
        self.solde = self.solde - montant
        return True


compte = Compte("Léa")
compte.deposer(50)

if compte.retirer(80):
    print("Retrait accepté")
else:
    print("Retrait refusé")

print("Solde :", compte.solde)
