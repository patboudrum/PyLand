# Indice 1

Ajoute d'abord Max : c'est un dictionnaire comme les autres, placé à la fin de la liste. Ensuite, une boucle parcourt les joueurs, et un `if` à l'intérieur choisit ceux qu'on affiche.

# Indice 2

`joueurs.append({...})` reçoit un dictionnaire avec les clés `"nom"` et `"score"`. Dans `for joueur in joueurs:`, le score se lit avec `joueur["score"]`. « Au moins 10 » s'écrit `>= 10`. Pour afficher, le plus simple est `print(joueur["nom"], ":", joueur["score"])`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
animaux = [{"nom": "Rex", "age": 3}, {"nom": "Mina", "age": 8}]
animaux.append({"nom": "Bulle", "age": 1})
for animal in animaux:
    if animal["age"] < 5:
        print(animal["nom"], ":", animal["age"])
```
