# Indice 1

Avance dans l'ordre. Écris d'abord `total`, puis essaie-la avec `print(panier[0].total())` : tu dois voir `4`. Ajoute ensuite le pain, et finis par la boucle.

# Indice 2

- `total` : un `return`, avec `self.prix` et `self.quantite`.
- Le pain est un objet, comme les deux autres : crée-le avec `Article(...)` entre les parenthèses de `panier.append(...)`.
- Avant la boucle, `somme = 0`. Dans la boucle, affiche l'article et ajoute `article.total()` à la somme. Après la boucle, affiche la somme.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
class Trajet:
    def __init__(self, ville, distance, fois):
        self.ville = ville
        self.distance = distance
        self.fois = fois

    def kilometres(self):
        return self.distance * self.fois

trajets = [Trajet("Lille", 30, 2)]
trajets.append(Trajet("Arras", 50, 1))

somme = 0
for trajet in trajets:
    print(f"{trajet.ville} : {trajet.kilometres()}")
    somme = somme + trajet.kilometres()
print("Kilomètres :", somme)
```
