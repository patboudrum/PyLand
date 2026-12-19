Une **fonction** est un morceau de programme auquel on donne un nom, pour le réutiliser autant de fois qu'on veut. Tu en connais déjà : `print`, `input`, `len`. Voici comment créer la tienne avec `def` :

```python
def double(nombre):
    return nombre * 2

resultat = double(4)
print(resultat)
```

- `def double(nombre):` définit la fonction `double`. `nombre` est son **paramètre** : la valeur qu'on lui donne quand on l'appelle. La ligne se termine par `:`, et le contenu est décalé de 4 espaces.
- `return nombre * 2` **renvoie** le résultat à l'endroit où la fonction a été appelée.
- `double(4)` **appelle** la fonction avec la valeur 4 : le résultat, 8, est rangé dans `resultat`.

Ne confonds pas `return` et `print` : `print` **affiche** à l'écran, `return` **renvoie** une valeur qu'on peut ranger dans une variable ou calculer plus loin. Une fonction doit être définie **avant** d'être appelée, et définir une fonction ne l'exécute pas encore.

## À toi de jouer

Écris une fonction `carre` qui reçoit un nombre et **renvoie** son carré (le nombre multiplié par lui-même). Puis, dans ton programme, appelle-la pour **afficher le carré de 8**.

PyLand essaiera ta fonction avec d'autres nombres : elle doit renvoyer le résultat avec `return`, pas l'afficher.
