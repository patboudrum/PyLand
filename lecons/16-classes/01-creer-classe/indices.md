# Indice 1

Commence par la classe seule : `class Livre:`, puis, décalé de 4 espaces, `def __init__(self, titre, pages):`. Reprends l'exemple du chien et demande-toi ce qui remplace `nom` et `age`.

# Indice 2

- Dans `__init__`, il faut une ligne par attribut : `self.titre = titre`, et une autre pour `pages`.
- En dehors de la classe, sans décalage, crée chaque livre et range-le dans une variable : `premier = Livre(..., ...)`.
- Pour afficher, lis les attributs avec un point : `premier.titre`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
class Ville:
    def __init__(self, nom, habitants):
        self.nom = nom
        self.habitants = habitants

lyon = Ville("Lyon", 520000)
nantes = Ville("Nantes", 325000)
print(f"{lyon.nom} : {lyon.habitants} habitants")
print(f"{nantes.nom} : {nantes.habitants} habitants")
```
