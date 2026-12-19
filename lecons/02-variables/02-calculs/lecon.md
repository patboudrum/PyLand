Python sait calculer. Voici les opérations, avec `7` et `2` comme exemple :

- `7 + 2` donne `9` (addition)
- `7 - 2` donne `5` (soustraction)
- `7 * 2` donne `14` (multiplication)
- `7 / 2` donne `3.5` (division ; le résultat s'écrit avec un **point**, pas une virgule)
- `7 // 2` donne `3` (division entière : combien de fois `2` rentre dans `7`)
- `7 % 2` donne `1` (le **reste** de cette division)

Comme en mathématiques, la multiplication passe avant l'addition : `2 + 3 * 4` donne `14`. Les parenthèses changent l'ordre : `(2 + 3) * 4` donne `20`.

On range souvent le résultat d'un calcul dans une variable, puis on l'affiche :

```python
total = 7 * 2
print(total)
```

## À toi de jouer

Le programme de départ contient quatre variables. Ajoute la suite pour afficher, **chacun sur sa ligne** et sans autre texte :

1. le total à payer (`prix` multiplié par `quantite`) ;
2. le nombre de billes que reçoit chaque enfant quand on partage `billes` entre `enfants` en parts égales ;
3. le nombre de billes qui restent après ce partage.

Utilise les **variables** plutôt que des nombres écrits à la main : ton programme marchera alors même si on change les valeurs de départ.

Il doit afficher :

```text
24
3
2
```
