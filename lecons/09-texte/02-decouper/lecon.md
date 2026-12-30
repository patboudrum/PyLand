Un texte est une suite de caractères. Comme dans une liste, chacun a un **indice**, qui commence à 0 :

```python
mot = "Python"
print(mot[0])
print(mot[-1])
print(mot[0:3])
```

Ce programme affiche `P`, puis `n` (`-1` désigne le **dernier** caractère), puis `Pyt` : `[0:3]` prend les caractères de 0 à 2. Comme avec `range`, la fin est **exclue**.

Pour travailler avec les **mots** d'une phrase, `split()` (« découper ») les range dans une liste :

```python
phrase = "Vive les crêpes"
mots = phrase.split()
print(mots)
print(mots[2])
```

Ce programme affiche `['Vive', 'les', 'crêpes']`, puis `crêpes`.

`join` (« joindre ») fait le contraire : il recolle une liste de textes. On écrit d'abord ce qu'on veut mettre **entre** les mots :

```python
print(" + ".join(mots))
```

Avec la même liste, on obtient `Vive + les + crêpes`.

## À toi de jouer

Le programme de départ demande une phrase. Écris la suite pour afficher, chacun sur sa ligne :

1. le nombre de **mots** de la phrase ;
2. la première **lettre** de la phrase ;
3. les mots de la phrase, séparés par des tirets `-`.

Si l'utilisateur tape `Le chat dort`, le programme doit afficher :

```text
3
L
Le-chat-dort
```

Utilise `split` et `join`.
