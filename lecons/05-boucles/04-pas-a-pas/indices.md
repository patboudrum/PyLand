# Indice 1

Lance le programme avec **Pas à pas**, réponds 4, puis fais au moins deux tours de boucle. Note la valeur de `total` à la fin du premier tour, puis regarde ce qu'elle devient au début du deuxième.

# Indice 2

Les lignes décalées sous le `for` sont exécutées **à chaque tour**. Une ligne placée avant la boucle, sans décalage, n'est exécutée qu'**une seule fois**. Parmi les lignes de la boucle, laquelle ne devrait servir qu'une fois, au départ ?

# Indice 3

Un exemple proche, avec un autre sujet : compter les lettres de trois mots.

```python
lettres = 0
for i in range(3):
    mot = input("Un mot ? ")
    lettres = lettres + len(mot)
print(lettres, "lettres en tout")
```

Le compteur `lettres` est créé avant la boucle, et la boucle ne fait que l'augmenter.
