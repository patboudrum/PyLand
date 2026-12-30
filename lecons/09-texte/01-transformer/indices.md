# Indice 1

Trois transformations, une par ligne, dans l'ordre de la consigne. L'ordre compte : si tu remplaces les espaces avant de nettoyer les bords, il restera des `_` autour du mot. Et n'oublie pas de **ranger** chaque résultat.

# Indice 2

Chaque ligne a la forme `pseudo = pseudo.outil()`. Les outils sont `strip()`, `lower()`, puis `replace(...)`, qui reçoit deux textes : ce qu'on cherche, `" "`, et ce qu'on met à la place, `"_"`.

# Indice 3

Un exemple proche, avec un autre sujet :

```python
titre = "  Le Petit Prince "
titre = titre.strip()
titre = titre.upper()
titre = titre.replace("E", "3")
print(titre)
```
