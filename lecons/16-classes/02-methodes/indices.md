# Indice 1

Écris une méthode à la fois, et exécute après chacune. `deposer` change le solde de l'objet : pense à `self.solde`, avec `self.` devant. Une fois `deposer` écrite, le programme doit afficher `Solde : 50`.

# Indice 2

- `deposer` : le nouveau solde vaut l'ancien plus le montant. N'oublie pas de le ranger : `self.solde = ...`.
- `retirer` : compare d'abord `montant` et `self.solde` avec un `if`. Si le montant est trop grand, `return False`. Sinon, enlève-le du solde, puis `return True`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
class Bouteille:
    def __init__(self):
        self.contenu = 0

    def remplir(self, litres):
        self.contenu = self.contenu + litres

    def boire(self, litres):
        if litres > self.contenu:
            return False
        self.contenu = self.contenu - litres
        return True

gourde = Bouteille()
gourde.remplir(2)
print(gourde.boire(1))
print(gourde.contenu)
```
