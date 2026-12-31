Un objet garde des informations. Il peut aussi savoir **faire** des choses. Une fonction écrite dans une classe s'appelle une **méthode** :

```python
class Chien:
    def __init__(self, nom, age):
        self.nom = nom
        self.age = age

    def vieillir(self, annees):
        self.age = self.age + annees

    def est_vieux(self):
        return self.age >= 10

rex = Chien("Rex", 3)
rex.vieillir(2)
print(rex.age)
print(rex.est_vieux())
```

Ce programme affiche `5`, puis `False`.

Tu en utilises depuis longtemps sans le savoir : `texte.upper()` et `liste.append(3)` sont des méthodes.

## Le rôle de `self`

Le premier paramètre d'une méthode est toujours `self` : c'est **l'objet écrit avant le point**. Dans `rex.vieillir(2)`, `self` est `rex`, et `annees` vaut `2`. Tu ne donnes donc qu'une valeur entre les parenthèses.

Dans une méthode, on écrit toujours `self.age` pour parler de l'attribut. Écrire `age` tout seul désignerait une simple variable, que Python ne connaît pas ici.

## Agir ou répondre

Comme une fonction, une méthode peut :

- **agir** : `vieillir` change l'objet et ne renvoie rien ;
- **répondre** : `est_vieux` renvoie `True` (vrai) ou `False` (faux) avec `return`. On peut alors l'utiliser directement dans un `if` :

```python
if rex.est_vieux():
    print("Il faut le ménager.")
else:
    print("En pleine forme !")
```

Une méthode peut aussi faire les deux : agir, puis dire si tout s'est bien passé.

## À toi de jouer

Le programme de départ contient une classe `Compte`, qui garde l'argent de poche de quelqu'un. Écris ses deux méthodes :

1. `deposer(montant)` ajoute le montant au `solde` ;
2. `retirer(montant)` : s'il y a **assez d'argent**, elle enlève le montant du solde et renvoie `True` ; sinon, elle ne change rien et renvoie `False`.

Le programme doit alors afficher :

```text
Retrait refusé
Solde : 50
```

PyLand essaiera tes méthodes avec d'autres montants. On a le droit de retirer tout ce qu'il y a sur le compte.
