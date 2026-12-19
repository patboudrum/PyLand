La boucle `for` répète un nombre de fois connu à l'avance. Quand on ne sait pas combien de tours seront nécessaires, on utilise `while` (« tant que ») : elle répète ses lignes **tant que** sa condition est vraie.

```python
compteur = 1
while compteur <= 3:
    print("Tour numéro", compteur)
    compteur = compteur + 1
print("Fini !")
```

Python teste la condition **avant chaque tour**. Quand `compteur` vaut 4, la condition `compteur <= 3` est fausse : la boucle s'arrête, et le programme continue avec la ligne suivante non décalée.

La ligne `compteur = compteur + 1` se lit « calcule `compteur + 1`, puis range le résultat dans `compteur` » : elle augmente le compteur de 1 à chaque tour. Elle est indispensable : sans elle, la condition resterait vraie pour toujours et le programme tournerait sans fin (une **boucle infinie**). Si cela t'arrive, clique sur **Arrêter** (ou F5).

Même chose pour additionner : `total = total + nombre` ajoute `nombre` à `total`.

## À toi de jouer

Le programme de départ crée `total` (qui vaut 0) et demande un premier nombre. Écris la suite pour que, **tant que le nombre n'est pas 0**, le programme :

- ajoute le nombre à `total` ;
- demande le nombre suivant.

Quand l'utilisateur tape `0`, la boucle s'arrête et le programme affiche le total. Par exemple, avec les réponses 3, 4, 5 puis 0, il affiche 12. Le 0 final ne sert qu'à terminer.
