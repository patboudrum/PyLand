Avec un dictionnaire, tu peux décrire un chien : `{"nom": "Rex", "age": 3}`. Mais rien n'empêche d'oublier une clé, ou de l'écrire autrement la fois suivante. Une **classe** est un modèle que tu écris une seule fois. Elle fabrique ensuite des **objets** qui ont tous la même forme.

```python
class Chien:
    def __init__(self, nom, age):
        self.nom = nom
        self.age = age

rex = Chien("Rex", 3)
print(rex.nom)
```

Ce programme affiche `Rex`. Ligne par ligne :

- `class Chien:` crée la classe. Son nom commence par une **majuscule**, et tout son contenu est décalé.
- `def __init__(self, nom, age):` est une fonction spéciale, que Python lance tout seul à chaque nouvel objet. Son nom s'écrit avec **deux** tirets bas de chaque côté.
- `self` désigne **l'objet qu'on est en train de créer**. `self.nom = nom` range la valeur reçue dans cet objet. On dit que `nom` et `age` sont ses **attributs**.
- `Chien("Rex", 3)` crée un objet. Tu donnes seulement le nom et l'âge : Python s'occupe de `self`.

## Plusieurs objets

Chaque objet garde ses propres attributs. On les lit, et on les change, avec un point :

```python
rex = Chien("Rex", 3)
luna = Chien("Luna", 7)
rex.age = 4
print(f"{rex.nom} : {rex.age} ans")
print(f"{luna.nom} : {luna.age} ans")
```

Ce programme affiche `Rex : 4 ans`, puis `Luna : 7 ans` : changer Rex ne change pas Luna.

Si tu écris `print(rex)`, Python affiche quelque chose comme `<__main__.Chien object at 0x...>`. Ce n'est pas une erreur : il te dit que c'est un objet de la classe `Chien`. Affiche plutôt ses attributs.

## À toi de jouer

1. Écris une classe `Livre`. Son `__init__` reçoit un `titre` et un nombre de `pages`, et les range dans l'objet.
2. Crée deux livres : `Matilda`, qui a 240 pages, et `Momo`, qui en a 320.
3. Affiche-les en te servant de leurs attributs :

```text
Matilda : 240 pages
Momo : 320 pages
```

PyLand essaiera ta classe avec d'autres livres.
