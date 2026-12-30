Une liste peut changer après sa création. Prenons `ages = [30, 12, 45]` :

- `ages[0] = 31` **remplace** le premier élément ;
- `ages.remove(12)` **retire** la valeur 12 (la première trouvée) ;
- `ages.sort()` **trie** la liste, du plus petit au plus grand.

Si la valeur à retirer n'est pas dans la liste, `remove` provoque une erreur. Le mot `in` (« dans ») permet de vérifier avant :

```python
ages = [30, 12, 45]
if 12 in ages:
    ages.remove(12)
print(ages)
```

Ce programme affiche `[30, 45]`.

Attention au piège : `sort` modifie la liste **sur place** et ne renvoie rien. Écris `ages.sort()` tout seul sur sa ligne, et jamais `ages = ages.sort()`, qui remplacerait ta liste par `None` (« rien »).

Pour une liste de nombres, trois fonctions font les calculs à ta place : `sum(ages)` donne la **somme**, `min(ages)` le plus petit, `max(ages)` le plus grand.

## À toi de jouer

Le programme de départ contient une liste de `notes`. Écris la suite pour, **dans cet ordre** :

1. remplacer la première note par `14` ;
2. retirer la note `7` ;
3. trier la liste, puis l'afficher ;
4. afficher la meilleure note, avec `max` ;
5. afficher la moyenne : la somme des notes divisée par leur nombre (avec `sum` et `len`).

Il doit afficher :

```text
[10, 14, 15]
15
13.0
```
