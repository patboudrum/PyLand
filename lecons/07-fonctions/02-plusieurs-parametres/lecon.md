Une fonction peut recevoir **plusieurs valeurs**, séparées par des virgules. On les donne dans le même ordre au moment de l'appel :

```python
def afficher_prix(article, prix):
    print(f"{article} : {prix} pièces")

afficher_prix("Épée", 50)
```

Ce programme affiche `Épée : 50 pièces`. Cette fonction n'a pas de `return` : elle **fait une action** (afficher) au lieu de renvoyer un résultat. On l'appelle donc toute seule sur sa ligne, sans `print` autour.

On peut aussi donner à un paramètre une **valeur par défaut**, avec `=`. Elle sert quand on ne précise rien :

```python
def afficher_prix(article, prix=10):
    print(f"{article} : {prix} pièces")

afficher_prix("Potion")
afficher_prix("Épée", 50)
```

Le premier appel affiche `Potion : 10 pièces`, le second `Épée : 50 pièces`. Les paramètres qui ont une valeur par défaut se placent toujours **à la fin**.

## À toi de jouer

Écris une fonction `saluer` qui reçoit un `prenom` et un `salut`, et qui **affiche** le message. Si on ne précise pas le `salut`, il vaut `"Bonjour"`.

Appelle-la ensuite deux fois : avec `"Léa"` seulement, puis avec `"Tom"` et `"Coucou"`. Le programme doit afficher :

```text
Bonjour, Léa !
Coucou, Tom !
```
