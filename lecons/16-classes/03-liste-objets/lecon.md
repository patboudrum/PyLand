Un objet est une valeur comme une autre : on peut le ranger dans une liste. C'est ainsi qu'un programme gère les ennemis d'un jeu, les élèves d'une classe ou les articles d'un magasin.

```python
class Chien:
    def __init__(self, nom, age):
        self.nom = nom
        self.age = age

    def age_humain(self):
        return self.age * 7

chiens = [Chien("Rex", 3), Chien("Luna", 7)]
chiens.append(Chien("Filou", 1))
```

La liste contient maintenant trois objets. `chiens[0]` est le premier, et `chiens[0].nom` vaut `"Rex"`.

## Parcourir les objets

Avec une boucle, on reçoit un objet à chaque tour. On peut lire ses attributs et appeler ses méthodes :

```python
for chien in chiens:
    print(f"{chien.nom} : {chien.age_humain()}")
```

Ce programme affiche `Rex : 21`, `Luna : 49`, puis `Filou : 7`. N'oublie pas les parenthèses de `age_humain()` : sans elles, la méthode n'est pas appelée.

## Faire un total

Pour additionner, on part de zéro et on ajoute un peu à chaque tour :

```python
somme = 0
for chien in chiens:
    somme = somme + chien.age
print("Somme des âges :", somme)
```

Le dernier `print` n'est pas décalé : il s'exécute une seule fois, après la boucle.

## À toi de jouer

Le programme de départ contient une classe `Article` et un `panier` avec deux articles. Complète-le :

1. écris la méthode `total()` : elle renvoie le prix multiplié par la quantité ;
2. ajoute au panier un article `Pain`, au prix de `2`, en quantité `3` ;
3. parcours le panier pour afficher le nom et le total de chaque article, puis le total du panier.

Le programme doit afficher :

```text
Lait : 4
Fromage : 10
Pain : 6
Total : 20
```
