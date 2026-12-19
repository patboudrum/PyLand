Un **commentaire** est une note écrite pour les humains. Il commence par le signe `#` : Python ignore tout ce qui suit, jusqu'à la fin de la ligne.

```python
# Ceci est un commentaire : Python ne le lit pas
print("Salut")  # on peut aussi en mettre après une instruction
```

Ce programme affiche seulement `Salut`.

Les commentaires servent à deux choses :

- **expliquer** ce que fait le programme, pour toi dans un mois ou pour quelqu'un d'autre ;
- **désactiver** une ligne sans l'effacer : on met `#` devant, et il suffira de l'enlever pour la réactiver.

Attention : un `#` écrit à l'intérieur d'un texte entre guillemets n'est pas un commentaire. `print("Mot #1")` affiche bien le `#`.

## À toi de jouer

Le programme de départ affiche trois lignes. Modifie-le pour que :

1. une ligne de commentaire explique ce que fait le programme ;
2. la ligne `print("Message secret")` ne s'exécute plus, mais **reste dans le programme** (ne l'efface pas : transforme-la en commentaire).

Il doit alors afficher seulement :

```text
Bonjour
Au revoir
```
