Un texte s'écrit entre guillemets. On peut le garder dans une variable, l'assembler avec d'autres valeurs et compter ses caractères.

**Assembler un texte avec des variables.** Le plus pratique est la *f-string* : on place un `f` juste avant le premier guillemet, et on écrit les noms de variables entre accolades. Python remplace chaque `{nom}` par sa valeur :

```python
prenom = "Tom"
print(f"Salut {prenom} !")
```

Ce programme affiche `Salut Tom !`.

On peut aussi coller des textes avec `+` (`"Salut " + prenom`), mais il faut penser aux espaces, et cela ne marche qu'entre textes.

**Compter les caractères.** `len(texte)` donne le nombre de caractères d'un texte (`len` vient de l'anglais *length*, « longueur ») :

```python
mot = "Salut"
print(len(mot))
```

Ce programme affiche `5`.

## À toi de jouer

Le programme de départ contient deux variables, `prenom` et `ville`. Écris la suite pour afficher :

1. une phrase construite **avec les variables** ;
2. le nombre de lettres du prénom, calculé avec `len`.

Il doit afficher :

```text
Léa habite à Lyon
3
```
