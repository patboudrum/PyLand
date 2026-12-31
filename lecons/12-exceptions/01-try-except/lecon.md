Jusqu'ici, dès qu'une erreur arrive, ton programme s'arrête net. C'est gênant quand l'erreur vient de la personne qui l'utilise : elle tape `douze` au lieu de `12`, et tout est perdu.

Avec `try` (« essaie ») et `except` (« sauf si »), tu **prévois** l'erreur et tu décides quoi faire :

```python
try:
    age = int(input("Ton âge ? "))
    print("Dans 10 ans, tu auras", age + 10, "ans")
except ValueError:
    print("Écris ton âge en chiffres")
print("Merci !")
```

- Python essaie les lignes du bloc `try`.
- Si tout va bien, il saute le bloc `except`.
- Si une `ValueError` se produit, il quitte **tout de suite** le bloc `try` et exécute le bloc `except`.
- Dans les deux cas, le programme continue ensuite : `Merci !` s'affiche toujours.

`ValueError` est le **nom de l'erreur** prévue. Tu le connais déjà : c'est le mot que Python écrit au début de la dernière ligne de son message. Pour savoir quel nom écrire, provoque l'erreur et lis-le !

On peut prévoir plusieurs erreurs, avec un `except` pour chacune :

```python
try:
    total = int(input("Total ? "))
    print(100 / total)
except ValueError:
    print("Il faut un nombre")
except ZeroDivisionError:
    print("Le total ne peut pas être zéro")
```

Donne toujours le nom de l'erreur. Un `except:` tout seul attrape **toutes** les erreurs, même tes fautes de frappe : tu ne les verrais plus.

## À toi de jouer

Le programme de départ partage 20 bonbons entre des amis. Exécute-le trois fois, avec `4`, puis `quatre`, puis `0`, et lis les erreurs. Ensuite, modifie-le pour qu'il ne s'arrête plus :

1. si la réponse n'est pas un nombre, il affiche `Ce n'est pas un nombre` ;
2. si la réponse est `0`, il affiche `Il faut au moins un ami` ;
3. dans tous les cas, il termine par `À bientôt !`.

Avec la réponse `4`, il affiche toujours `5`, puis `À bientôt !`.
